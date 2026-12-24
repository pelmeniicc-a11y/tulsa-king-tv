import Foundation
import Network

func wifi() -> String? {
    var head: UnsafeMutablePointer<ifaddrs>?
    guard getifaddrs(&head)==0, let head else {return nil}
    defer { freeifaddrs(head) }
    for p in sequence(first:head,next:{$0.pointee.ifa_next}) {
        let i=p.pointee
        if String(cString:i.ifa_name)=="en0",let a=i.ifa_addr,a.pointee.sa_family==AF_INET {
            var host=[CChar](repeating:0,count:128)
            getnameinfo(a,socklen_t(a.pointee.sa_len),&host,128,nil,0,NI_NUMERICHOST)
            let ip=String(cString:host)
            if ip.hasPrefix("192.168.") || ip.hasPrefix("10.") || (ip.hasPrefix("172.") && (16...31).contains(Int(ip.split(separator:".")[1]) ?? 0)) {return ip}
        }
    }
    return nil
}
enum Issue:Error {case unsupported,missing}
let hls="application/vnd.apple.mpegurl"
func allowed(_ u:URL)->Bool {
    u.scheme=="https" && u.host?.hasSuffix(".bright67.online")==true && u.port==nil && u.user==nil
}
class Relay:NSObject,URLSessionTaskDelegate,@unchecked Sendable {
    let host=wifi() ?? "127.0.0.1"
    let prefix="/"+UUID().uuidString+"/"
    var listener:NWListener?
    var tvMode=false
    var report:((String)->Void)?
    var info:(()->Data)?
    var cache=NSCache<NSString,NSData>()
    var files=[String:(Data,String)]()
    var sources=[String:URL]()
    var headers=[String:Data]()
    var alternatives=[String:String]()
    var segmentLists=[[(String,Double,Double)]]()
    var duration=0.0
    var qualities=[String]()
    lazy var client=URLSession(configuration:.ephemeral,delegate:self,delegateQueue:nil)
    func stop(){listener?.cancel();client.invalidateAndCancel()}
    func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,newRequest request:URLRequest,completionHandler:@escaping(URLRequest?)->Void){completionHandler(nil)}
    func fetch(_ u:URL) async throws -> Data {
        guard allowed(u) else {throw Issue.unsupported}
        let (d,r)=try await client.data(from:u)
        if (r as? HTTPURLResponse)?.statusCode==404{throw Issue.missing}
        guard (r as? HTTPURLResponse)?.statusCode==200 else {if tvTest{print("http",(r as? HTTPURLResponse)?.statusCode ?? 0);fflush(stdout)};throw Issue.unsupported}
        return d
    }
    func save(_ name:String,_ text:String,_ type:String=hls){files[prefix+name]=(Data(text.utf8),type)}
    func playlist(_ u:URL) async throws -> [String] {
        let text=String(decoding:try await fetch(u),as:UTF8.self)
        guard text.hasPrefix("#EXTM3U"),!text.contains("KEY:"),!text.contains("BYTERANGE") else {throw Issue.unsupported}
        return text.components(separatedBy:.newlines).filter{!$0.isEmpty}
    }
    func variant(_ u:URL,_ name:String) async throws {
        let lines=try await playlist(u)
        guard lines.contains("#EXT-X-ENDLIST") else {throw Issue.unsupported}
        var total=0.0,previous=0.0
        var header=Data(),list=[(String,Double,Double)]()
        if tvMode{
            guard let map=lines.first(where:{$0.hasPrefix("#EXT-X-MAP:")}),let raw=map.split(separator:"\"").dropFirst().first,let initURL=URL(string:String(raw),relativeTo:u)?.absoluteURL else{throw Issue.unsupported}
            header=try await fetch(initURL)
        }
        func link(_ path:String,_ ext:String)throws->String{
            guard let url=URL(string:path,relativeTo:u)?.absoluteURL,allowed(url) else {throw Issue.unsupported}
            let key="f\(sources.count)."+ext
            sources[prefix+key]=url
            return key
        }
        let result=try lines.map{ line -> String in
            if line.hasPrefix("#EXTINF:"){total+=Double(line.dropFirst(8).prefix{$0 != ","}) ?? 0}
            if line.hasPrefix("#EXT-X-MAP:URI=\""), let path=line.split(separator:"\"").dropFirst().first {
                if tvMode{return ""}
                return "#EXT-X-MAP:URI=\""+(try link(String(path),"mp4"))+"\""
            }
            if line.contains("URI="){throw Issue.unsupported}
            if line.hasPrefix("#"){return line}
            let key=try link(line,tvMode ? "ts" : "m4s")
            if tvMode{
                headers[prefix+key]=header
                list.append((prefix+key,previous,total))
                previous=total
            }
            return key
        }
        if tvMode{segmentLists.append(list)}
        duration=max(duration,total)
        save(name,result.joined(separator:"\n")+"\n")
    }
    func prepare(_ u:URL,_ sub:URL?) async throws {
        let lines=try await playlist(u)
        var variants=[(String,String)]()
        for (i,l) in lines.enumerated() where l.hasPrefix("#EXT-X-STREAM-INF:") {
            guard i+1<lines.count,let url=URL(string:lines[i+1],relativeTo:u)?.absoluteURL else {continue}
            let label=l.contains("x1080") ? "1080p" : l.contains("x720") ? "720p" : "Track\(i)"
            try await variant(url,label+".m3u8")
            qualities.append(label)
            variants.append((l,label))
        }
        guard !variants.isEmpty,duration>0 else {throw Issue.unsupported}
        if segmentLists.count==2{
            for (a,b) in zip(segmentLists[0],segmentLists[1]) where abs(a.1-b.1)<0.08 && abs(a.2-b.2)<0.08 {
                alternatives[a.0]=b.0;alternatives[b.0]=a.0
            }
        }
        var header="#EXTM3U\n#EXT-X-VERSION:7\n"
        if let sub,let data=try? await fetch(sub) {
            let raw=String(decoding:data,as:UTF8.self).replacingOccurrences(of:"\r",with:"")
            if raw.contains(" --> "){
                let cues=raw.components(separatedBy:"\n").map{$0.contains(" --> ") ? $0.replacingOccurrences(of:",",with:".") : $0}.joined(separator:"\n")
                save("text.vtt","WEBVTT\nX-TIMESTAMP-MAP=LOCAL:00:00:00.000,MPEGTS:0\n\n"+cues.replacingOccurrences(of:"WEBVTT\n",with:"")+"\n\n","text/vtt")
                save("text.m3u8","#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-TARGETDURATION:\(Int(ceil(duration)))\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:\(duration),\ntext.vtt\n#EXT-X-ENDLIST\n")
                header+="#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID=\"cc\",NAME=\"CineSrc\",DEFAULT=YES,AUTOSELECT=YES,FORCED=NO,URI=\"text.m3u8\"\n"
            }
        }
        var all=header
        for (line,label) in variants {
            let entry=line+(header.contains("SUBTITLES") ? ",SUBTITLES=\"cc\"" : "")+"\n"+label+".m3u8\n"
            save(label+"-master.m3u8",header+entry)
            all+=entry
        }
        save("Auto-master.m3u8",all)
    }
    func segment(_ path:String,_ url:URL) async throws ->Data{
        var key=path
        let data:Data
        do{data=try await fetch(url)}
        catch Issue.missing{
            guard let other=alternatives[path],let backup=sources[other] else{throw Issue.missing}
            key=other
            if tvTest{print("alternate quality")}
            data=try await fetch(backup)
        }
        guard tvMode,let header=headers[key] else{return data}
        let process=Process(),input=Pipe(),output=Pipe()
        if tvTest && path.hasSuffix("/f6.ts"){
            let probe=Process(),pipe=Pipe(),log=Pipe()
            probe.executableURL=Bundle.main.executableURL!.deletingLastPathComponent().appendingPathComponent("ffmpeg")
            probe.arguments=["-nostdin","-i","pipe:0","-vn","-af","volumedetect","-f","null","-"]
            probe.standardInput=pipe;probe.standardError=log;probe.standardOutput=FileHandle.nullDevice
            try probe.run()
            DispatchQueue.global().async{try? pipe.fileHandleForWriting.write(contentsOf:header+data);try? pipe.fileHandleForWriting.close()}
            let result=String(decoding:log.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
            for line in result.split(separator:"\n") where line.contains("mean_volume") || line.contains("Audio:") || line.contains("max_volume"){print(line.prefix(120))}
        }
        process.executableURL=Bundle.main.executableURL!.deletingLastPathComponent().appendingPathComponent("ffmpeg")
        process.arguments=["-v","error","-nostdin","-copyts","-i","pipe:0","-map","0:v:0","-map","0:a:0","-c","copy","-mpegts_copyts","1","-muxdelay","0","-f","mpegts","pipe:1"]
        process.standardInput=input;process.standardOutput=output;process.standardError=FileHandle.nullDevice
        try process.run()
        DispatchQueue.global().async{
            try? input.fileHandleForWriting.write(contentsOf:header+data)
            try? input.fileHandleForWriting.close()
        }
        let bytes=output.fileHandleForReading.readDataToEndOfFile()
        process.waitUntilExit()
        guard process.terminationStatus==0,bytes.first==0x47 else{throw Issue.unsupported}
        return bytes
    }
    func start(_ ready:@escaping(Bool)->Void)throws{
        let params=NWParameters.tcp
        params.allowLocalEndpointReuse=true
        params.requiredLocalEndpoint = .hostPort(host:NWEndpoint.Host(host),port:tvMode ? 49517 : .any)
        let l=try NWListener(using:params)
        listener=l
        l.stateUpdateHandler={s in
            switch s {case .ready:ready(true);case .failed:ready(false);default:break}
        }
        l.newConnectionHandler={ [weak self] c in
            if self?.tvMode==true {
                guard case let .hostPort(host,_) = c.endpoint, String(describing:host).split(separator:"%").first=="192.0.2.20" else {c.cancel();return}
            }
            c.start(queue:.main)
            DispatchQueue.main.asyncAfter(deadline:.now()+45){c.cancel()}
            self?.read(c,Data())
        }
        l.start(queue:.main)
    }
    func read(_ c:NWConnection,_ bytes:Data){
        c.receive(minimumIncompleteLength:1,maximumLength:16384){[weak self] chunk,_,end,_ in
            guard let self,let chunk,bytes.count<16384 else {c.cancel();return}
            let input=bytes+chunk
            let req=String(decoding:input,as:UTF8.self)
            guard req.contains("\r\n\r\n") else {if end{c.cancel()}else{self.read(c,input)};return}
            let parts=req.split(separator:" ")
            guard parts.count>2,["GET","HEAD"].contains(parts[0]) else {c.cancel();return}
            let path=String(parts[1])
            if tvTest{print("TV request",path.split(separator:"/").last.map{String($0.prefix(32))} ?? "");fflush(stdout)}
            Task { @MainActor in
                var file=self.files[path]
                if self.tvMode && path=="/now",let d=self.info?(){file=(d,"application/json")}
                if self.tvMode && path.hasPrefix(self.prefix+"report/"){
                    self.report?(String(path.dropFirst(self.prefix.count+7)))
                    file=(Data(),"text/plain")
                }
                if let u=self.sources[path]{
                    if let d=self.cache.object(forKey:path as NSString){file=(d as Data,"video/mp4")}
                    else if let d=try? await self.segment(path,u){
                        self.cache.totalCostLimit=48000000
                        self.cache.setObject(d as NSData,forKey:path as NSString,cost:d.count)
                        file=(d,"video/mp4")
                    }
                }
                if path.hasSuffix(".ts"),let data=file?.0{file=(data,"video/mp2t")}
                var (body,type)=file ?? (Data(),"text/plain")
                var status=file == nil ? "404 Not Found" : "200 OK"
                var range=""
                if let line=req.lowercased().components(separatedBy:"\r\n").first(where:{$0.hasPrefix("range: bytes=")}) {
                    let limits=line.dropFirst(13).components(separatedBy:"-")
                    if limits.count==2,let a=Int(limits[0]),a>=0,a<body.count {
                        let b=min(Int(limits[1]) ?? body.count-1,body.count-1)
                        if b>=a {
                            status="206 Partial Content"
                            range="Content-Range: bytes \(a)-\(b)/\(body.count)\r\n"
                            body=body.subdata(in:a..<(b+1))
                        }
                    }
                }
                if tvTest && path.hasSuffix("m4s"){print(status,body.count);fflush(stdout)}
                var response=Data("HTTP/1.1 \(status)\r\nContent-Type: \(type)\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *\r\nAccept-Ranges: bytes\r\n\(range)Content-Length: \(body.count)\r\nConnection: close\r\n\r\n".utf8)
                if parts[0]=="GET"{response+=body}
                c.send(content:response,completion:.contentProcessed{_ in c.cancel()})
            }
        }
    }
}
