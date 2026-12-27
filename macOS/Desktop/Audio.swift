import Cocoa
import AVFoundation
import WebKit

enum StreamProbe {
    static func tracks(_ url: URL) async throws -> [[String:Any]] {
        let asset = AVURLAsset(url:url)
        var rows = [[String:Any]]()
        for track in try await asset.loadTracks(withMediaType:.audio) {
            guard let format = try await track.load(.formatDescriptions).first,
                  let asbd = CMAudioFormatDescriptionGetStreamBasicDescription(format)?.pointee else {continue}
            let code = asbd.mFormatID
            let bytes = [24,16,8,0].map { UInt8(truncatingIfNeeded:code >> $0) }
            let codec = String(bytes:bytes,encoding:.ascii) ?? ""
            let layout = CMAudioFormatDescriptionGetChannelLayout(format,sizeOut:nil)?.pointee.mChannelLayoutTag
            let surround = [kAudioChannelLayoutTag_MPEG_5_1_A,kAudioChannelLayoutTag_MPEG_5_1_B,
                            kAudioChannelLayoutTag_MPEG_5_1_C,kAudioChannelLayoutTag_MPEG_5_1_D]
            let language = try await track.load(.languageCode) ?? ""
            let rate = try await track.load(.estimatedDataRate)
            rows.append(["codec":codec,"id":track.trackID,"language":language,
                         "layout":surround.contains(layout ?? 0) ? "5.1" : "",
                         "channels":asbd.mChannelsPerFrame,"bit_rate":rate.isFinite ? rate : 0])
        }
        return rows
    }
}

// One user-initiated read of the configured receiver. No discovery, writes or redirects.
final class ReceiverRead: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,
                    newRequest request:URLRequest,completionHandler:@escaping (URLRequest?)->Void) {
        completionHandler(nil)
    }
    static func parse(_ data:Data) throws -> [String:String] {
        let envelope = try XMLDocument(data:data,options:.nodeLoadExternalEntitiesNever)
        guard let raw = try envelope.nodes(forXPath:"//*[local-name()='AudioConfig']").first?.stringValue else{return [:]}
        let config = try XMLDocument(xmlString:raw,options:.nodeLoadExternalEntitiesNever)
        var result=[String:String]()
        for key in ["soundMode","inputFormat","inputChannels","connection"] {
            if let value=try config.nodes(forXPath:"//*[local-name()='\(key)']").first?.stringValue {
                result[key]=String(value.prefix(55))
            }
        }
        return result
    }
    func read(_ host:String) async throws -> [String:String] {
        let parts=host.split(separator:".",omittingEmptySubsequences:false).compactMap{UInt8($0)}
        guard parts.count==4,parts.map({String($0)}).joined(separator:".")==host,
              parts[0]==10 || (parts[0]==192 && parts[1]==168) ||
              (parts[0]==172 && (16...31).contains(parts[1])) else{throw URLError(.badURL)}
        let urn="urn:schemas-denon-com:service:ACT:1"
        var req=URLRequest(url:URL(string:"http://\(host):60006/ACT/control")!,timeoutInterval:4)
        req.httpMethod="POST"
        req.setValue("text/xml; charset=utf-8",forHTTPHeaderField:"Content-Type")
        req.setValue("\"\(urn)#GetAudioConfig\"",forHTTPHeaderField:"SOAPAction")
        req.httpBody=Data("""
        <s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:GetAudioConfig xmlns:u="\(urn)"/></s:Body></s:Envelope>
        """.utf8)
        let config=URLSessionConfiguration.ephemeral
        config.connectionProxyDictionary=[:]
        let session=URLSession(configuration:config,delegate:self,delegateQueue:nil)
        defer {session.invalidateAndCancel()}
        let (data,response)=try await session.data(for:req)
        guard data.count<131072,(response as? HTTPURLResponse)?.statusCode==200 else{throw URLError(.badServerResponse)}
        return try Self.parse(data)
    }
}
extension Desktop {
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame,web.url?.isFileURL==true,
              let body=message.body as? [String:Any] else{return}
        if desktopCommand(body){return}
        if body["action"] as? String=="receiver" {
            Task { @MainActor in
                do {
                    let host=try String(contentsOf:directory.appendingPathComponent("receiver"),encoding:.utf8)
                    let data=try await ReceiverRead().read(host.trimmingCharacters(in:.whitespacesAndNewlines))
                    web.callAsyncJavaScript("note('Denon   ·   '+receiverText(data),8500)",arguments:["data":data],in:nil,in:.page)
                } catch { _ = try? await web.evaluateJavaScript("note('Denon unavailable · Check receiver address and local network',5500)") }
            }
        }
        guard body["action"] as? String=="probe",let id=body["id"] as? Int,
              let path=body["url"] as? String,let url=URL(string:path),
              url.scheme=="https",url.host=="archive.org",url.path.hasPrefix("/download/"),
              url.pathExtension.lowercased()=="mp4",url.port==nil,url.user==nil else{return}
        Task { @MainActor in
            guard let tracks=try? await StreamProbe.tracks(url) else{return}
            web.callAsyncJavaScript("receiveProbe(id,tracks)",arguments:["id":id,"tracks":tracks],in:nil,in:.page)
        }
    }
}

extension Desktop {
    // Diagnostic launch only. A silent fixture is played outside the watch-history player.
    func verifyAudio(){
        let url=directory.appendingPathComponent("test51.mp4")
        guard CommandLine.arguments.contains("--verify-media"),
              let data=try? Data(contentsOf:url),data.count<1000000 else{return}
        Task { @MainActor in
            do {
                let tracks=try await StreamProbe.tracks(url)
                let sample=Data("<Envelope><AudioConfig>&lt;AudioConfig&gt;&lt;soundMode&gt;MOVIE&lt;/soundMode&gt;&lt;/AudioConfig&gt;</AudioConfig></Envelope>".utf8)
                guard try ReceiverRead.parse(sample)==["soundMode":"MOVIE"] else{return}
                let result=try await web.callAsyncJavaScript("""
                  const v=document.createElement('video');v.muted=true;v.playsInline=true;
                  v.src='data:video/mp4;base64,'+clip;
                  document.body.appendChild(v);
                  try{
                    await v.play();await new Promise(r=>setTimeout(r,1400));
                    v.streamMeta=tracks;
                    const audio=pickAudio(htmlTracks(v));
                    window.previewVerified=v.currentTime>0&&v.videoWidth>0;
                    return [window.previewVerified,tracks[0].channels,tracks[0].layout,formatTrack(audio||{}).badge]
                  }finally{v.pause();v.remove()}
                """,arguments:["tracks":tracks,"clip":data.base64EncodedString()],in:nil,contentWorld:.page)
                let report=try JSONSerialization.data(withJSONObject:result as Any)
                try report.write(to:directory.appendingPathComponent("audio-test.json"),options:.atomic)
            } catch {NSLog("Local media diagnostic failed")}
        }
    }
}
