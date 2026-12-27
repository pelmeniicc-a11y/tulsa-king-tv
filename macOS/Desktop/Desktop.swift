import UniformTypeIdentifiers
import Cocoa
import WebKit
import AVKit
import CoreAudio
import MediaPlayer

extension Desktop {
    func setupDesktop() {
        var address=AudioObjectPropertyAddress(mSelector:kAudioHardwarePropertyDefaultOutputDevice,mScope:kAudioObjectPropertyScopeGlobal,mElement:0)
        AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject),&address,.main){ [weak self] _,_ in
            self?.pausePlayback()
        }
        let center=MPRemoteCommandCenter.shared()
        for (command,js) in [(center.togglePlayPauseCommand,"desk62.toggle()"),(center.playCommand,"if(frame)command('play')"),(center.pauseCommand,"desk62.pause()")] {
            command.addTarget { [weak self] _ in
                DispatchQueue.main.async {self?.web.evaluateJavaScript(js)}
                return .success
            }
        }
    }
    func pausePlayback(){
        web.evaluateJavaScript("window.desk62?.pause()")
        localPlayer?.pause()
    }
    func applicationWillHide(_ notification:Notification){pausePlayback()}
    func desktopCommand(_ data:[String:Any])->Bool {
        switch data["action"] as? String {
        case "dashboard": dashboard()
        case "full": window.toggleFullScreen(nil)
        case "mini","normal":
            if window.styleMask.contains(.fullScreen){return true}
            if let original=regular {
                regular=nil
                window.level = .normal
                window.collectionBehavior = []
                window.minSize=NSSize(width:720,height:430)
                window.setFrame(original,display:true)
                window.setFrameAutosaveName("HomeCinema62")
            } else if data["action"] as? String=="mini",let screen=window.screen {
                regular=window.frame
                window.setFrameAutosaveName("")
                window.level = .floating
                window.collectionBehavior=[.canJoinAllSpaces,.fullScreenAuxiliary]
                window.minSize=NSSize(width:360,height:225)
                let rect=screen.visibleFrame
                window.setFrame(NSRect(x:rect.maxX-498,y:rect.minY+18,width:480,height:300),display:true)
            }
        case "external":
            guard let raw=data["url"] as? String,raw.range(of:"^https://embed[.]vidrift[.]net/embed/(movie/[0-9]+|tv/[0-9]+/[0-9]+/[0-9]+)$",options:.regularExpression) != nil, let url=URL(string:raw) else{return true}
            NSWorkspace.shared.open(url)
        case "openFile":
            let panel=NSOpenPanel()
            panel.allowedContentTypes=[.movie,.video]
            panel.beginSheetModal(for:window){ [weak self] result in
                guard result == .OK,let url=panel.url,url.isFileURL,let self=self else{return}
                self.pausePlayback()
                self.localWindow?.close()
                let w=NSWindow(contentRect:NSRect(x:0,y:0,width:900,height:506),styleMask:[.titled,.resizable,.closable,.miniaturizable],backing:.buffered,defer:false)
                w.isReleasedWhenClosed=false
                let v=AVPlayerView(frame:w.contentView!.bounds)
                let player=AVPlayer(url:url)
                v.player=player
                v.allowsPictureInPicturePlayback=true
                w.contentView=v
                w.title=url.lastPathComponent
                self.localWindow=w
                self.localPlayer=player
                NotificationCenter.default.addObserver(forName:NSWindow.willCloseNotification,object:w,queue:.main){[weak player] _ in player?.pause()}
                w.center()
                w.makeKeyAndOrderFront(nil)
                player.play()
            }
        default:return false
        }
        return true
    }
}
