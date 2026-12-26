import Cocoa
import WebKit

final class Desktop: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    let directory = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Series Cloud")
    let site = URL(string:"https://series.example.invalid")!
    let window = NSWindow(contentRect:NSRect(x:0,y:0,width:1152,height:648),styleMask:[.titled,.resizable,.closable,.miniaturizable],backing:.buffered,defer:false)
    var web: WKWebView!
    var report: Timer?
    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.allowsAirPlayForMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self,name:"seriesDesktop")
        web = WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate=self
        window.delegate=self
        window.title="Series"
        window.backgroundColor = .black
        window.minSize=NSSize(width:720,height:430)
        window.contentView!.addSubview(web)
        layout()
        window.center()
        let bar=NSMenu(), root=NSMenuItem(), menu=NSMenu()
        bar.addItem(root)
        root.submenu=menu
        for (name,sel,key) in [("Series Cloud…",#selector(dashboard),"d"),("Search",#selector(search),"f"),("Back",#selector(back),"["),("Full Screen",#selector(full),"f"),("AirPlay",#selector(airplay),"a"),("Picture in Picture",#selector(pip),"p"),("Quit Series",#selector(quit),"q")] {
            let item=menu.addItem(withTitle:name,action:sel,keyEquivalent:key)
            item.target=self
            if name=="Full Screen" {item.keyEquivalentModifierMask=[.control,.command]}
        }
        NSApp.mainMenu=bar
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        window.makeFirstResponder(web)
        let dir=Bundle.main.resourceURL!.appendingPathComponent("TV")
        web.loadFileURL(dir.appendingPathComponent("index.html"),allowingReadAccessTo:dir)
        if CommandLine.arguments.contains("--verify") {
            report=Timer.scheduledTimer(withTimeInterval:3,repeats:true){[weak self] _ in self?.verify()}
        }
    }
    func userContentController(_ userContentController: WKUserContentController,didReceive message: WKScriptMessage) {}
    func layout(){
        let size=window.contentView!.bounds.size, z=min(size.width/1920,size.height/1080)
        web.frame=NSRect(x:(size.width-1920*z)/2,y:(size.height-1080*z)/2,width:1920*z,height:1080*z)
        web.pageZoom=z
    }
    func windowDidResize(_ notification: Notification){layout()}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func webView(_ webView: WKWebView,decidePolicyFor action: WKNavigationAction,decisionHandler: @escaping (WKNavigationActionPolicy)->Void){
        let url=action.request.url
        let permitted=action.targetFrame?.isMainFrame==true ? url?.isFileURL==true : action.targetFrame != nil
        decisionHandler(permitted ? .allow : .cancel)
    }
    func webView(_ view:WKWebView,didFinish navigation:WKNavigation!){
        let file=directory.appendingPathComponent("enroll")
        guard view.url?.isFileURL==true,let code=try? String(contentsOf:file,encoding:.utf8) else{return}
        try? FileManager.default.removeItem(at:file)
        view.callAsyncJavaScript("return await SeriesCloud.pair(code)",arguments:["code":code],in:nil,in:.page){ result in
            if case .failure = result {view.evaluateJavaScript("note('Pairing failed · check connection')")}
        }
    }
    var checked=false
    func verify(){
        if !checked {
            checked=true
            web.evaluateJavaScript("""
            (()=>{
              if(mode!=='home'||frame)return false;
              document.querySelectorAll('.tabs span')[4].click();
              const ok=mode==='keyboard'&&document.querySelectorAll('.keyboard span').length===40;
              handle(27);
              const v=document.createElement('video');
              v.muted=true;v.playsInline=true;v.style.cssText='position:fixed;right:60px;top:80px;width:580px;z-index:10000';
              v.src='https://archive.org/download/'+trailers[3085];
              document.body.appendChild(v);
              v.ontimeupdate=()=>{if(v.currentTime>1)window.previewVerified=v.videoWidth>0};
              v.play().catch(()=>{});
              setTimeout(()=>{v.pause();v.remove()},11000);
              return ok&&mode==='home'
            })()
            """){value,_ in
                if let ok=value as? Bool {try? Data(String(ok).utf8).write(to:self.directory.appendingPathComponent("navigation.txt"))}
            }
        }
        web.evaluateJavaScript("[mode,SeriesCloud.status,Object.values(vault).filter(x=>x.saved).length,Object.keys(feedback).length,Object.keys(snapshot()).length,innerWidth,innerHeight,document.querySelectorAll('.strip>div').length,!!window.webkit.messageHandlers.seriesDesktop,!!window.previewVerified,Object.entries(JSON.parse(localStorage.getItem('cloud.baseline')||'{}').data||{}).every(([k,v])=>localStorage.getItem(k)===v)]"){value,_ in
            guard let list=value as? [Any],let data=try? JSONSerialization.data(withJSONObject:list) else{return}
            try? data.write(to:self.directory.appendingPathComponent("verify.json"),options:.atomic)
        }
    }
    var quitting=false
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        guard web != nil else{return .terminateNow}
        quitting=true
        let finish={ [weak self] in
            if self?.quitting==true {self?.quitting=false;NSApp.reply(toApplicationShouldTerminate:true)}
        }
        DispatchQueue.main.asyncAfter(deadline:.now()+2,execute:finish)
        web.callAsyncJavaScript("if(frame)persist();await SeriesCloud.sync()",arguments:[:],in:nil,in:.page){_ in finish()}
        return .terminateLater
    }
    @objc func back(){web.evaluateJavaScript("handle(27)")}
    @objc func search(){web.evaluateJavaScript("if(!frame&&['home','nav'].includes(mode))handle(405)")}
    @objc func full(){window.toggleFullScreen(nil)}
    @objc func airplay(){web.evaluateJavaScript("if(frame&&native()&&frame.webkitShowPlaybackTargetPicker)frame.webkitShowPlaybackTargetPicker();else note('AirPlay requires supported native video')")}
    @objc func pip(){web.evaluateJavaScript("if(frame&&native()&&frame.webkitSupportsPresentationMode?.('picture-in-picture'))frame.webkitSetPresentationMode('picture-in-picture');else note('Picture in Picture requires supported native video')")}
    @objc func quit(){NSApp.terminate(nil)}
    @objc func dashboard(){
        guard let key=try? String(contentsOf:directory.appendingPathComponent("owner"),encoding:.utf8) else{web.evaluateJavaScript("note('Set up Series Cloud first')");return}
        var req=URLRequest(url:site.appendingPathComponent("api"))
        req.httpMethod="POST"
        req.setValue("Bearer "+key,forHTTPHeaderField:"Authorization")
        req.setValue("application/json",forHTTPHeaderField:"Content-Type")
        req.httpBody=Data(#"{"op":"ticket","type":2}"#.utf8)
        URLSession.shared.dataTask(with:req){data,_,_ in
            DispatchQueue.main.async{
                guard let data=data,let reply=try? JSONDecoder().decode([String:String].self,from:data),let ticket=reply["ticket"] else{self.web.evaluateJavaScript("note('Cloud unavailable')");return}
                let board=NSPasteboard.general
                board.clearContents()
                board.setString(ticket,forType:.string)
                let count=board.changeCount
                DispatchQueue.main.asyncAfter(deadline:.now()+90){if board.changeCount==count{board.clearContents()}}
                let alert=NSAlert()
                alert.messageText="Your one-time code is copied"
                alert.informativeText="Paste it on the Series Cloud page within 90 seconds. Keep the code private."
                alert.addButton(withTitle:"Open dashboard")
                alert.addButton(withTitle:"Cancel")
                if alert.runModal() == .alertFirstButtonReturn {NSWorkspace.shared.open(self.site)}
            }
        }.resume()
    }
}
let app=NSApplication.shared
let desktop=Desktop()
app.setActivationPolicy(.regular)
app.delegate=desktop
app.run()
