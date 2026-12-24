import Cocoa
import WebKit
import AVKit
import AVFoundation

let test=CommandLine.arguments.contains("--test")
let tvTest=CommandLine.arguments.contains("--tv")
let prefs=UserDefaults.standard
let initial="https://dacify.net/tv.html?id=153312"
let script=#"""
(()=>{
if(self===top && location.hostname==='dacify.net'){
  window.episodeInfo=()=>{
    let current=document.querySelector('.episode.playing')
    if(!current)return []
    let s=document.querySelector('select')?.value || '1', [n,title]=current.innerText.trim().split(/\n+/)
    return [location.pathname+'-'+new URL(location).searchParams.get('id')+'-'+s+'-'+n,document.title.split('|')[0]+' · S'+s+' E'+n+'  '+title]
  }
  window.nextShow=()=>{
    let next=document.querySelector('.episode.playing')?.nextElementSibling
    if(next?.matches('.episode')){next.click();return true}
    let s=document.querySelector('select')
    if(!s||s.selectedIndex+1>=s.length)return false
    s.selectedIndex++;s.dispatchEvent(new Event('change',{bubbles:true}))
    setTimeout(()=>document.querySelector('.episode')?.click(),1800)
    return true
  }
  let prior=''
  setInterval(()=>{
    let id=episodeInfo()[0]||''
    if(id!==prior){prior=id;webkit.messageHandlers.series.postMessage({episode:id})}
  },250)
}
if(location.hostname!=='cinesrc.st')return
let sent='', first=0
setInterval(()=>{
 let v=document.querySelector('video')
 if(v){v.muted=true;if(!v.paused)v.pause()}
 let list=performance.getEntriesByType('resource').map(e=>e.name)
 let master=list.filter(x=>x.includes('master.m3u8')).pop()
 let sub=list.filter(x=>x.startsWith('https://subs.bright67.online/')).pop()||''
 if(!master)return
 if(!first)first=Date.now()
 if(!sub&&Date.now()-first<4000)return
 if(sent===master+sub)return
 sent=master+sub
 webkit.messageHandlers.series.postMessage({master,sub})
},400)
})()
"""#
@MainActor class Series:NSObject,NSApplicationDelegate,WKScriptMessageHandler,WKNavigationDelegate {
    let win=NSWindow(contentRect:NSMakeRect(0,0,1080,710),styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
    let player=AVPlayer(), screen=AVPlayerView(), status=NSTextField(labelWithString:"Choose an episode and select CineSrc")
    let quality=NSPopUpButton(), cc=NSButton(checkboxWithTitle:"Subtitles",target:nil,action:nil)
    let auto=NSButton(checkboxWithTitle:"Play next",target:nil,action:nil)
    let tv=NSButton(checkboxWithTitle:"TV app",target:nil,action:nil)
    var selectedURL:URL?
    var selectedSub:URL?
    var tvPosition=0.0

    var web:WKWebView!
    var relay:Relay?
    var key="", title="", last="", currentID=""
    var timer:Timer?
    var stage=0
    var pending:Double?
    var attempts=0
    var lastTime=0.0
    var lastExternal=false
    var playbackObservation:NSObjectProtocol?
    func button(_ name:String,_ action:Selector)->NSButton {NSButton(title:name,target:self,action:action)}
    func applicationDidFinishLaunching(_ note:Notification){
        let menu=NSMenu()
        let main=menu.addItem(withTitle:"Series",action:nil,keyEquivalent:"")
        main.submenu=NSMenu()
        main.submenu?.addItem(withTitle:"Quit Series",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit=menu.addItem(withTitle:"Edit",action:nil,keyEquivalent:"")
        edit.submenu=NSMenu()
        for (s,k) in [("Copy","c"),("Paste","v"),("Select All","a")] {edit.submenu?.addItem(withTitle:s,action:Selector(s=="Select All" ? "selectAll:" : s.lowercased()+":"),keyEquivalent:k)}
        NSApp.mainMenu=menu
        let config=WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback=[]
        config.userContentController.add(self,name:"series")
        config.userContentController.addUserScript(WKUserScript(source:script,injectionTime:.atDocumentEnd,forMainFrameOnly:false))
        web=WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate=self
        player.allowsExternalPlayback=true
        player.isMuted=test
        screen.player=player
        screen.controlsStyle = .floating
        screen.showsFullScreenToggleButton=true
        tv.state=test ? .off : (tvTest || prefs.string(forKey:"tv") != "off" ? .on : .off)
        tv.target=self;tv.action=#selector(toggleTV)
        quality.addItem(withTitle:"Auto")
        quality.target=self;quality.action=#selector(changeQuality)
        cc.target=self;cc.action=#selector(captions)
        cc.state=prefs.string(forKey:"cc")=="off" ? .off : .on
        auto.state=prefs.string(forKey:"next")=="off" ? .off : .on
        auto.target=self;auto.action=#selector(saveOptions)
        let bar=NSStackView(views:[button("‹",#selector(back)),button("Browse",#selector(browse)),button("Tulsa King",#selector(home)),button("CineSrc",#selector(cine)),button("Player",#selector(show)),NSView(),tv,quality,cc,auto,button("Next →",#selector(next))])
        bar.spacing=10
        let root=win.contentView!
        status.lineBreakMode = .byTruncatingTail
        status.textColor = .secondaryLabelColor
        status.font = .systemFont(ofSize:12,weight:.medium)
        for v in [bar,status,web!,screen] as [NSView]{
            v.translatesAutoresizingMaskIntoConstraints=false
            root.addSubview(v)
            let pad:CGFloat=(v===bar || v===status) ? 16 : 0
            v.leadingAnchor.constraint(equalTo:root.leadingAnchor,constant:pad).isActive=true
            v.trailingAnchor.constraint(equalTo:root.trailingAnchor,constant:-pad).isActive=true
            if pad==0{
                v.topAnchor.constraint(equalTo:status.bottomAnchor,constant:10).isActive=true
                v.bottomAnchor.constraint(equalTo:root.bottomAnchor).isActive=true
            }
        }
        bar.topAnchor.constraint(equalTo:root.topAnchor,constant:10).isActive=true
        status.topAnchor.constraint(equalTo:bar.bottomAnchor,constant:6).isActive=true
        win.minSize=NSMakeSize(890,510)
        win.title="Series"
        win.center();win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        screen.isHidden=true
        defer { home() }
        timer=Timer.scheduledTimer(timeInterval:1,target:self,selector:#selector(tick),userInfo:nil,repeats:true)
        if test || tvTest {
            if test { cc.state = .on; DispatchQueue.main.asyncAfter(deadline:.now()+70){print("timeout");exit(2)} }
            web.configuration.userContentController.addUserScript(WKUserScript(source:"if(self===top){let t=setInterval(()=>{let b=[...document.querySelectorAll('button')];b.find(x=>x.innerText=='Watch now')?.click();let c=b.find(x=>x.innerText=='CineSrc');if(c){c.click();clearInterval(t)}},700)}",injectionTime:.atDocumentEnd,forMainFrameOnly:true))
        }
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        let u=action.request.url
        let ok=action.targetFrame?.isMainFrame==false || (u?.scheme=="https" && u?.host=="dacify.net")
        decisionHandler(ok ? .allow : .cancel)
    }
    @objc func cine(){
        browse()
        web.evaluateJavaScript("""
        (()=>{let find=t=>[...document.querySelectorAll('button')].find(x=>x.innerText===t);
        if(!find('CineSrc'))find('Watch now')?.click();
        setTimeout(()=>find('CineSrc')?.click(),400)})()
        """)
    }
    @objc func back(){browse();web.goBack()}
    @objc func home(){browse();web.load(URLRequest(url:URL(string:initial)!))}
    @objc func browse(){screen.isHidden=true;web.isHidden=false;status.stringValue="Choose an episode and CineSrc. Turn off TV app for Mac playback and AirPlay."}
    @objc func show(){if player.currentItem != nil{web.isHidden=true;screen.isHidden=false;status.stringValue=title}}
    @objc func next(){
        web.evaluateJavaScript("window.nextShow?.()"){value,_ in
            self.browse()
            self.status.stringValue=value as? Bool==true ? "Loading next episode…" : "Select another episode or season."
        }
    }
    @objc func saveOptions(){if !test && !tvTest{prefs.set(auto.state == .on ? "on":"off",forKey:"next");prefs.set(cc.state == .on ? "on":"off",forKey:"cc")}}
    @objc func captions(){
        saveOptions()
        guard let item=player.currentItem,let group=item.asset.mediaSelectionGroup(forMediaCharacteristic:.legible) else{return}
        item.select(cc.state == .on ? group.options.first : nil,in:group)
    }
    func userContentController(_ c:WKUserContentController,didReceive m:WKScriptMessage){
        guard let info=m.body as? [String:String] else{return}
        if m.frameInfo.isMainFrame,let id=info["episode"]{currentID=id;return}
        guard m.frameInfo.securityOrigin.host=="cinesrc.st",let raw=info["master"],let u=URL(string:raw),allowed(u),let sub=info["sub"],last != raw+sub else{return}
        web.evaluateJavaScript("window.episodeInfo?.()"){value,_ in
            guard let a=value as? [String],a.count==2 else{return}
            self.last=raw+sub
            self.load(u,URL(string:sub),a)
        }
    }
    func load(_ u:URL,_ sub:URL?,_ a:[String]){
        progress()
        selectedURL=u;selectedSub=sub
        player.pause()
        player.replaceCurrentItem(with:nil)
        relay?.stop()
        let r=Relay()
        relay=r
        r.tvMode=tv.state == .on
        r.info={ [weak self,weak r] in
            guard let self,let r else{return Data()}
            let obj:[String:Any]=["base":r.prefix,"quality":self.quality.titleOfSelectedItem ?? "Auto","cc":self.cc.state == .on && self.cc.isEnabled,"title":self.title,"start":self.tvPosition]
            return (try? JSONSerialization.data(withJSONObject:obj)) ?? Data()
        }
        r.report={ [weak self] value in
            guard let self else{return}
            if value=="ended" {
                if !tvTest{prefs.removeObject(forKey:self.key)}
                if self.auto.state == .on && self.key==self.currentID{self.next()}
            }else if let t=Double(value),t.isFinite,t>=0,t<86400{
                self.tvPosition=t
                if !tvTest && t>1{prefs.set(t,forKey:self.key)}
                self.status.stringValue=self.title+"  •  Samsung TV  •  "+String(format:"%02d:%02d",Int(t)/60,Int(t)%60)
            }else if value.hasPrefix("error"){self.status.stringValue="TV playback issue · "+value}
        }
        attempts=0;lastTime=0
        key=a[0];title=a[1]
        status.stringValue="Preparing "+title
        if test || tvTest{print("Preparing",key,sub != nil);fflush(stdout)}
        Task {
            do {
                try await r.prepare(u,sub)
                guard relay===r else{return}
                try r.start{[weak self,weak r] ok in
                    guard let self,let r,self.relay===r else{return}
                    if tvTest{print("ready",ok);fflush(stdout)};guard ok else{self.status.stringValue="Local playback service unavailable";return}
                    let choice=tvTest ? "Auto" : self.quality.numberOfItems==1 && !test ? (prefs.string(forKey:"quality") ?? "Auto") : (self.quality.titleOfSelectedItem ?? "Auto")
                    self.quality.removeAllItems()
                    self.quality.addItems(withTitles:["Auto"]+r.qualities)
                    if choice=="Auto" || r.qualities.contains(choice){self.quality.selectItem(withTitle:choice)}
                    self.cc.isEnabled=r.files[r.prefix+"text.vtt"] != nil
                    self.play(test ? 32:prefs.double(forKey:self.key))
                }
            }catch{if relay===r{status.stringValue="Could not prepare this stream. Reopen CineSrc to retry.";if test || tvTest{print("prepare failed",(error as NSError).code);fflush(stdout)}}}
        }
    }
    @objc func toggleTV(){
        prefs.set(tv.state == .on ? "on":"off",forKey:"tv")
        if let u=selectedURL{load(u,selectedSub,[key,title])}
    }
    @objc func changeQuality(){if !test && !tvTest{prefs.set(quality.titleOfSelectedItem,forKey:"quality")};play(player.currentTime().seconds)}
    func play(_ position:Double){
        guard let r=relay,let port=r.listener?.port,let choice=quality.titleOfSelectedItem,let url=URL(string:"http://\(r.host):\(port)"+r.prefix+choice+"-master.m3u8") else{return}
        if r.tvMode{
            tvPosition=tvTest ? 70 : prefs.double(forKey:key)
            browse()
            status.stringValue=title+"  •  Open Tulsa King on your Samsung TV"
            return
        }
        let item=AVPlayerItem(url:url)
        if let old=playbackObservation{NotificationCenter.default.removeObserver(old)}
        playbackObservation=NotificationCenter.default.addObserver(forName:.AVPlayerItemDidPlayToEndTime,object:item,queue:.main){[weak self] _ in
            Task{@MainActor in
                guard let self else{return}
                if !test && !tvTest{prefs.removeObject(forKey:self.key)}
                if (test || self.auto.state == .on) && self.key==self.currentID {self.next()}
            }
        }
        pending=position.isFinite && position>0 && position<r.duration-10 ? position : 0
        player.replaceCurrentItem(with:item)
        show()
        item.preferredForwardBufferDuration=20
        
    }
    func progress(){
        let t=player.currentTime().seconds
        if !test,!tvTest,t.isFinite,t>2,let r=relay,t<r.duration-10,!key.isEmpty{prefs.set(t,forKey:key)}
    }
    @objc func tick(){
        
        guard let item=player.currentItem else{return}
        if player.isExternalPlaybackActive != lastExternal {
            lastExternal=player.isExternalPlaybackActive
            if tvTest{print("External",lastExternal);fflush(stdout)}
        }
        if item.status == .readyToPlay,let t=pending{
            pending=nil
            captions()
            if t>0 {
                player.seek(to:CMTime(seconds:t,preferredTimescale:600),toleranceBefore:.zero,toleranceAfter:.zero){ [weak self] _ in
                    Task{@MainActor in if self?.player.currentItem === item {self?.player.play()}}
                }
            }else{player.play()}
        }
        if player.currentTime().seconds>1{lastTime=player.currentTime().seconds}
        progress()
        if item.status == .failed{
            if attempts<2{attempts+=1;play(max(lastTime,pending ?? 0));return}
            status.stringValue="Playback failed. Open Browse and reselect CineSrc."
            if test{print("failed",item.error?.localizedDescription ?? "",(item.error as NSError?)?.code ?? 0,item.errorLog()?.events.last?.errorStatusCode ?? 0);exit(1)}
        }else if !screen.isHidden {
            status.stringValue=title+(player.isExternalPlaybackActive ? "  •  AirPlay" : "  •  "+(relay?.host=="127.0.0.1" ? "Local only" : "Use AirPlay in the video controls"))+(cc.isEnabled ? "" : "  •  No subtitle track")
        }
        if tvTest{print("TV",player.isExternalPlaybackActive,player.currentTime().seconds,item.presentationSize,cc.isEnabled);fflush(stdout)}
        if test && player.currentTime().seconds>32 && player.rate>0 && player.timeControlStatus == .playing {
            let g=item.asset.mediaSelectionGroup(forMediaCharacteristic:.legible)
            print("Playing",key,item.presentationSize,player.currentTime().seconds,"tracks",g?.options.count ?? 0,"selected",g.flatMap{item.currentMediaSelection.selectedMediaOption(in:$0)} != nil)
            if stage==0{stage=1;quality.selectItem(withTitle:"1080p");changeQuality()}
            else if stage==1 && player.currentTime().seconds>35{stage=2;player.seek(to:CMTime(seconds:item.duration.seconds-2,preferredTimescale:600),toleranceBefore:.zero,toleranceAfter:.zero)}
            else if stage==2 && key.hasSuffix("-02"){relay?.stop();exit(0)}
        }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
    func applicationWillTerminate(_ notification:Notification){progress();relay?.stop()}
}
let app=NSApplication.shared
let controller=MainActor.assumeIsolated { Series() }
app.setActivationPolicy(.regular)
app.delegate=controller
app.run()
