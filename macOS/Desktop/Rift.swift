import Cocoa
import WebKit

// The remote player has no app bridge, file access or persistent website data.
final class RiftPlayer:NSObject,WKNavigationDelegate,WKScriptMessageHandler {
    weak var owner:Desktop?
    let view:WKWebView
    let session:Int
    let options:[String:Any]
    var initial=true
    var started=false
    var lastReport=Date.distantPast
    init(_ owner:Desktop,_ data:[String:Any],_ id:Int){
        self.owner=owner
        session=id
        options=data
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.mediaTypesRequiringUserActionForPlayback=[]
        config.allowsAirPlayForMediaPlayback=true
        view=WKWebView(frame:owner.web.frame,configuration:config)
        super.init()
        let controller=config.userContentController
        controller.add(self,name:"riftEvent")
        controller.add(self,contentWorld:.defaultClient,name:"frameMetrics")
        controller.addUserScript(WKUserScript(source:"""
        if(location.origin==='https://embed.vidrift.net'){
          let stalls=0;
          document.addEventListener('waiting',()=>stalls++,true);
          setInterval(()=>{
            const v=document.querySelector('video'),q=v?.getVideoPlaybackQuality?.();
            if(q&&v.videoWidth)webkit.messageHandlers.frameMetrics.postMessage({
             width:v.videoWidth,height:v.videoHeight,dropped:q.droppedVideoFrames,
             total:q.totalVideoFrames,stalls,paused:v.paused,time:v.currentTime,duration:v.duration||0
            });
          },1000)
        }
        """,injectionTime:.atDocumentEnd,forMainFrameOnly:false,in:.defaultClient))
        view.navigationDelegate=self
        view.autoresizingMask=[.width,.height]
        owner.window.contentView?.addSubview(view)
        owner.window.makeFirstResponder(view)
    }
    func load(){
        guard let url=Bundle.main.url(forResource:"rift",withExtension:"html",subdirectory:"TV"),
              let page=try? String(contentsOf:url,encoding:.utf8) else {return relay(["type":"local:error"])}
        view.loadHTMLString(page,baseURL:nil)
    }
    func close(){
        let c=view.configuration.userContentController
        c.removeScriptMessageHandler(forName:"riftEvent")
        c.removeScriptMessageHandler(forName:"frameMetrics",contentWorld:.defaultClient)
        view.navigationDelegate=nil
        view.pauseAllMediaPlayback()
        view.stopLoading()
        view.removeFromSuperview()
        owner?.window.makeFirstResponder(owner?.web)
    }
    func webView(_ view:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
        let url=action.request.url
        if action.targetFrame?.isMainFrame==true {
            let allowed=initial && url?.scheme=="about"
            initial=false
            decisionHandler(allowed ? .allow:.cancel)
        }else{decisionHandler(action.targetFrame != nil && url?.scheme=="https" ? .allow:.cancel)}
    }
    func webView(_ view:WKWebView,didFinish navigation:WKNavigation!){
        guard !started else{return}
        started=true
        view.callAsyncJavaScript("start(data)",arguments:["data":options],in:nil,in:.page){[weak self] result in
            if case .failure=result {self?.relay(["type":"local:error"])}
        }
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){relay(["type":"local:error"])}
    func relay(_ event:[String:Any]){
        guard let owner=owner,owner.rift===self else{return}
        owner.web.callAsyncJavaScript("riftEvent(id,event)",arguments:["id":session,"event":event],in:nil,in:.page,completionHandler:nil)
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.webView===view,let body=message.body as? [String:Any],let owner=owner,owner.rift===self else{return}
        if message.name=="frameMetrics" {
            guard message.frameInfo.securityOrigin.host=="embed.vidrift.net",Date().timeIntervalSince(lastReport)>0.5 else{return}
            lastReport=Date()
            view.callAsyncJavaScript("metrics(data)",arguments:["data":body],in:nil,in:.page,completionHandler:nil)
            return
        }
        guard message.frameInfo.isMainFrame,let type=body["type"] as? String else{return}
        if type=="local:fullscreen" {
            if (body["on"] as? Bool) != owner.window.styleMask.contains(.fullScreen){owner.full()}
        }else if type=="local:mini"{_=owner.desktopCommand(["action":"mini"])}
        else{relay(body)}
    }
}
