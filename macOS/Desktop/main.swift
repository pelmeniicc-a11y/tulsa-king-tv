import Cocoa
import AVKit
import WebKit

final class Desktop: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    let directory = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Series Cloud")
    let site = URL(string:"https://series.example.invalid")!
    let window = NSWindow(contentRect:NSRect(x:0,y:0,width:1152,height:648),styleMask:[.titled,.resizable,.closable,.miniaturizable],backing:.buffered,defer:false)
    var web: WKWebView!
    var rift:RiftPlayer?
    var opera:OperaPlayer?
    var regular:NSRect?
    var localWindow:NSWindow?
    var localPlayer:AVPlayer?
    let playerTest=CommandLine.arguments.contains("--verify-provider")
    var report: Timer?
    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        if playerTest{config.websiteDataStore = .nonPersistent()}
        config.allowsAirPlayForMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self,name:"seriesDesktop")
        web = WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate=self
        window.delegate=self
        window.title="Home Cinema"
        window.backgroundColor = .black
        window.minSize=NSSize(width:720,height:430)
        window.contentView!.addSubview(web)
        layout()
        window.center()
        window.setFrameAutosaveName("HomeCinema62")
        setupDesktop()
        let bar=NSMenu(), root=NSMenuItem(), menu=NSMenu()
        bar.addItem(root)
        root.submenu=menu
        func command(_ menu:NSMenu,_ title:String,_ action:Selector,_ key:String,_ modifiers:NSEvent.ModifierFlags = .command){
            let item=menu.addItem(withTitle:title,action:action,keyEquivalent:key)
            item.target=self
            item.keyEquivalentModifierMask=modifiers
        }
        func submenu(_ title:String)->NSMenu{
            let sub=NSMenu(title:title)
            bar.addItem(withTitle:title,action:nil,keyEquivalent:"").submenu=sub
            return sub
        }
        command(menu,"Settings…",#selector(preferences),",")
        command(menu,"Cloud Dashboard…",#selector(dashboard),"d")
        menu.addItem(.separator())
        menu.addItem(withTitle:"Hide Home Cinema",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        command(menu,"Quit Home Cinema",#selector(quit),"q")
        let file=submenu("File")
        command(file,"Open Video…",#selector(openVideo),"o")
        file.addItem(withTitle:"Close Window",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        let edit=NSMenu(title:"Edit")
        bar.addItem(withTitle:"Edit",action:nil,keyEquivalent:"").submenu=edit
        for (title,key) in [("Cut","x"),("Copy","c"),("Paste","v"),("Select All","a")]{
            edit.addItem(withTitle:title,action:NSSelectorFromString(key=="a" ? "selectAll:" : title.lowercased()+":"),keyEquivalent:key)
        }
        command(edit,"Find…",#selector(search),"f")
        let view=submenu("View")
        command(view,"Back",#selector(back),"[")
        command(view,"Toggle Sidebar",#selector(sidebar),"s",[.control,.command])
        view.addItem(.separator())
        for (n,title) in ["Home","Movies","Series","My List","History","New & Upcoming","Discover"].enumerated(){
            command(view,title,#selector(section(_:)),String(n+1))
            view.items.last?.tag=n
        }
        view.addItem(.separator())
        command(view,"Full Screen",#selector(full),"f",[.control,.command])
        let playback=submenu("Playback")
        command(playback,"Audio & Video…",#selector(audioOptions),"")
        command(playback,"AirPlay",#selector(airplay),"a",[.control,.command])
        command(playback,"Picture in Picture",#selector(pip),"p")
        for (name,sel,key) in [("Play / Pause",#selector(toggleVideo),"k"),("Switch source",#selector(switchSource),"j"),("Mini player",#selector(miniVideo),"m"),("Playback statistics",#selector(playerStats),"i")] {
            let item=playback.addItem(withTitle:name,action:sel,keyEquivalent:key)
            item.target=self
            if key=="m"{item.keyEquivalentModifierMask=[.shift,.command]}
        }
        let windows=submenu("Window")
        windows.addItem(withTitle:"Minimize",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        windows.addItem(withTitle:"Zoom",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        NSApp.windowsMenu=windows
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
    func layout(){
        web.frame=window.contentView!.bounds
    }
    func windowDidResize(_ notification: Notification){layout()}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
    func webView(_ webView: WKWebView,decidePolicyFor action: WKNavigationAction,decisionHandler: @escaping (WKNavigationActionPolicy)->Void){
        let url=action.request.url
        let permitted=action.targetFrame?.isMainFrame==true ? url?.isFileURL==true : action.targetFrame != nil
        decisionHandler(permitted ? .allow : .cancel)
    }
    func webView(_ view:WKWebView,didFinish navigation:WKNavigation!){
        if playerTest{
            guard !checked else{return}
            checked=true
            view.callAsyncJavaScript("""
              const wait=ms=>new Promise(r=>setTimeout(r,ms));
              if(read('cloud.device')||!window.desk62||!macRift())return ['Invalid test environment'];
              show=starter[0];episodes=tulsaEpisodes;index=episodes.findIndex(e=>idOf(e)==='3-9');
              if(index<0)return ['Missing test episode'];
              mode='guide';muted=true;quality=0;auto=false;
              save(key(),'123');save('duration-'+idOf(episodes[index]),'2318');
              const first=plan622().order[0];
              chooseProvider('VidRift');launch();
              const samples=[];
              for(let i=0;i<120&&frame?.rift;i++){
                await wait(500);
                if(samples.at(-1)!==Math.floor(time))samples.push(Math.floor(time));
                if(time>140)break;
              }
              if(frame){command('pause');await wait(800);closePlayer()}
              return [first,samples,position(episodes[index]),!frame,mode,!!read('cloud.device')]
            """,arguments:[:],in:nil,in:.page){value in
                let result=(try? value.get()) ?? ["test error"]
                if let data=try? JSONSerialization.data(withJSONObject:result){
                    try? data.write(to:self.directory.appendingPathComponent("provider-test.json"),options:.atomic)
                }
                NSApp.terminate(nil)
            }
            return
        }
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
            verifyAudio()
            if CommandLine.arguments.contains("--snapshot-home"){
                DispatchQueue.main.asyncAfter(deadline:.now()+7){self.web.takeSnapshot(with:nil){image,_ in
                    if let data=image?.tiffRepresentation {try? data.write(to:self.directory.appendingPathComponent("home.tiff"))}
                }}
            }
            web.evaluateJavaScript("""
            (()=>{
              if(mode!=='home'||frame)return false;
              desk62.navigate(3);
              const count=document.querySelectorAll('#studio .card62').length;
              desk62.navigate(6);desk62.find();
              const ok=count===Math.min(54,Object.values(vault).filter(x=>x.saved).length)&&document.activeElement.type==='search'&&document.querySelectorAll('#studio select').length>=4;
              desk62.navigate(1);
              document.querySelector('#studio .card62').click();
              const movieOK=mode==='guide'&&!!document.querySelector('#studio select');
              desk62.back();desk62.navigate(0);
              enter(starter[0],false);
              const guideOK=mode==='guide'&&!!document.querySelector('#studio .selected62');
              desk62.back();desk62.navigate(4);desk62.navigate(5);desk62.navigate(0);avMenu();
              const audioOK=mode==='audio'&&sheet.querySelectorAll('div').length===avOptions.length;
              desk62.navigate(0);
              return ok&&movieOK&&guideOK&&audioOK&&mode==='home'
            })()
            """){value,error in
                if let message=(error as NSError?)?.userInfo["WKJavaScriptExceptionMessage"] as? String {try? Data(message.utf8).write(to:self.directory.appendingPathComponent("navigation.txt"))}
                if let ok=value as? Bool {try? Data(String(ok).utf8).write(to:self.directory.appendingPathComponent("navigation.txt"))}
            }
        }
        web.evaluateJavaScript("[mode,SeriesCloud.status,Object.values(vault).filter(x=>x.saved).length,Object.keys(feedback).length,Object.keys(snapshot()).length,innerWidth,innerHeight,document.querySelectorAll('#studio .card62').length,!!window.webkit.messageHandlers.seriesDesktop,!!window.desk62,catalogue.length,films.length,feed62.air.length,Object.entries(JSON.parse(localStorage.getItem('cloud.baseline')||'{}').data||{}).every(([k,v])=>localStorage.getItem(k)===v)]"){value,_ in
            guard let list=value as? [Any],let data=try? JSONSerialization.data(withJSONObject:list) else{return}
            try? data.write(to:self.directory.appendingPathComponent("verify.json"),options:.atomic)
        }
    }
    var quitting=false
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        guard web != nil else{return .terminateNow}
        quitting=true
        opera?.close()
        let finish={ [weak self] in
            if self?.quitting==true {self?.quitting=false;NSApp.reply(toApplicationShouldTerminate:true)}
        }
        DispatchQueue.main.asyncAfter(deadline:.now()+2,execute:finish)
        web.callAsyncJavaScript("if(frame)persist();await SeriesCloud.sync()",arguments:[:],in:nil,in:.page){_ in finish()}
        return .terminateLater
    }
    @objc func toggleVideo(){web.evaluateJavaScript("desk62.toggle()")}
    @objc func switchSource(){web.evaluateJavaScript("if(frame)nextSource622(true)")}
    @objc func miniVideo(){_=desktopCommand(["action":"mini"])}
    @objc func playerStats(){
        if let opera {opera.send(["info":true])}
        else if let rift {rift.view.evaluateJavaScript("document.querySelector('#info').click()")}
        else {web.evaluateJavaScript("if(frame&&!frame.rift)infoPanel?hidePlaybackInfo():showPlaybackInfo()")}
    }
    @objc func preferences(){web.evaluateJavaScript("desk62.preferences()")}
    @objc func audioOptions(){web.evaluateJavaScript("desk62.audioPreferences()")}
    @objc func section(_ item:NSMenuItem){web.evaluateJavaScript("if(!frame&&sheet.hidden)desk62.navigate(\(item.tag))")}
    @objc func sidebar(){web.evaluateJavaScript("if(!frame)desk62.sidebar()")}
    @objc func openVideo(){_=desktopCommand(["action":"openFile"])}
    @objc func back(){web.evaluateJavaScript("desk62.back()")}
    @objc func search(){web.evaluateJavaScript("desk62.find()")}
    private var fullTransition=false
    func windowDidEnterFullScreen(_ notification:Notification){fullTransition=false}
    func windowDidExitFullScreen(_ notification:Notification){fullTransition=false}
    func windowDidFailToEnterFullScreen(_ window:NSWindow){fullTransition=false}
    func windowDidFailToExitFullScreen(_ window:NSWindow){fullTransition=false}
    @objc func full(){
        guard !fullTransition else{return}
        fullTransition=true
        window.toggleFullScreen(nil)
    }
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
