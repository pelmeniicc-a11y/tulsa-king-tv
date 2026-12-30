import Network
import Cocoa

// A single authenticated WebSocket, available only on this Mac while a title is open.
final class OperaPlayer {
    let listener:NWListener
    var socket:NWConnection?
    let key=UUID().uuidString+UUID().uuidString
    var onEvent:([String:Any])->Void={_ in}
    var closed=false
    var scratch:URL?
    var screen:CinemaScreen?
    weak var owner:Desktop?
    let app:URL
    let page:URL
    var data:[String:Any]
    init?(_ data:[String:Any],page:URL,owner:Desktop){
        self.owner=owner
        if data["opera"] as? Bool==true{
            guard let external=NSWorkspace.shared.urlForApplication(withBundleIdentifier:"com.operasoftware.OperaGX") else{return nil}
            app=external
        }else{
            let engine=Bundle.main.bundleURL.appendingPathComponent("Contents/Helpers/Electron.app/Contents/MacOS/Electron")
            guard FileManager.default.isExecutableFile(atPath:engine.path) else{return nil}
            app=engine
            screen=CinemaScreen(frame:owner.web.frame)
        }
        self.page=page
        self.data=data
        let config=NWParameters.tcp
        config.requiredLocalEndpoint = .hostPort(host:"127.0.0.1",port:.any)
        let ws=NWProtocolWebSocket.Options()
        ws.maximumMessageSize=4096
        ws.autoReplyPing=true
        config.defaultProtocolStack.applicationProtocols.insert(ws,at:0)
        guard let listener=try? NWListener(using:config) else{return nil}
        self.listener=listener
    }
    func start(){
        listener.newConnectionHandler={ [weak self] c in
            guard let self=self,!self.closed,self.socket==nil else{c.cancel();return}
            c.start(queue:.main)
            self.receive(c)
            DispatchQueue.main.asyncAfter(deadline:.now()+4){[weak self] in if self?.socket !== c {c.cancel()}}
        }
        listener.stateUpdateHandler={ [weak self] state in
            guard let self=self,!self.closed else{return}
            if case .failed=state {self.onEvent(["type":"local:error"]);return}
            guard case .ready=state,let port=self.listener.port else{return}
            let folder=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            let url=folder.appendingPathComponent("Home Cinema.html")
            do{
                try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
                self.scratch=folder
                let html=try String(contentsOf:self.page,encoding:.utf8)
                try html.replacingOccurrences(of:"__LOCAL_SESSION__",with:"\(port.rawValue)-\(self.key)").write(to:url,atomically:true,encoding:.utf8)
            }catch{self.onEvent(["type":"local:error"]);return}
            if let screen=self.screen,let owner=self.owner {
                screen.onExit={ [weak self] in self?.onEvent(["type":"local:error"]) }
                do{
                    try screen.start(self.app,url)
                    owner.window.contentView?.addSubview(screen)
                }catch{self.onEvent(["type":"local:error"])}
                return
            }
            let options=NSWorkspace.OpenConfiguration()
            NSWorkspace.shared.open([url],withApplicationAt:self.app,configuration:options){[weak self] _,err in
                if err != nil {DispatchQueue.main.async{self?.onEvent(["type":"local:error"])}}
            }
        }
        listener.start(queue:.main)
    }
    func receive(_ c:NWConnection){
        c.receiveMessage{[weak self] bytes,_,_,error in
            guard let self=self,!self.closed else{c.cancel();return}
            guard error==nil,let bytes=bytes,bytes.count<4096,let msg=try? JSONSerialization.jsonObject(with:bytes) as? [String:Any] else{
                c.cancel()
                if self.socket===c {self.onEvent(["type":"local:exit"])}
                return
            }
            if self.socket==nil{
                guard msg["key"] as? String==self.key else{c.cancel();return}
                self.socket=c
                self.clean()
                self.listener.cancel()
                self.onEvent(["type":"local:connected"])
                self.send(["start":self.data])
            }else if self.socket===c {
                self.onEvent(msg)
            }else{c.cancel();return}
            self.receive(c)
        }
    }
    func send(_ msg:[String:Any]){
        guard let socket=socket,let bytes=try? JSONSerialization.data(withJSONObject:msg) else{return}
        let meta=NWProtocolWebSocket.Metadata(opcode:.text)
        let context=NWConnection.ContentContext(identifier:"playback",metadata:[meta])
        socket.send(content:bytes,contentContext:context,isComplete:true,completion:.contentProcessed{_ in})
    }
    deinit{clean()}
    func clean(){
        if let folder=scratch{
            try? FileManager.default.removeItem(at:folder.appendingPathComponent("Home Cinema.html"))
            try? FileManager.default.removeItem(at:folder)
            scratch=nil
        }
    }
    func close(){
        clean()
        closed=true
        screen?.stop();screen=nil
        listener.cancel()
        send(["stop":true])
        if let socket=socket {DispatchQueue.main.asyncAfter(deadline:.now()+0.3){socket.cancel()}}
    }
}
