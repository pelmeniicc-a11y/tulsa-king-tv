import Cocoa

// A private child process decodes provider pages offscreen. Fixed-size BGRA
// frames travel over an anonymous pipe. Only the latest complete frame is shown.
final class CinemaScreen:NSView {
    let child=Process(),input=Pipe(),output=Pipe()
    var tracking:NSTrackingArea?
    private var cursorTimer:Timer?
    private var lastPointer:NSPoint?
    private func armCursor(){
        cursorTimer?.invalidate()
        cursorTimer=Timer.scheduledTimer(withTimeInterval:2.5,repeats:false){[weak self] _ in
            guard let self=self, !self.closing, let w=self.window, w.isKeyWindow,
                  w.styleMask.contains(.fullScreen), self.bounds.contains(self.convert(w.mouseLocationOutsideOfEventStream,from:nil)) else{return}
            NSCursor.setHiddenUntilMouseMoves(true)
        }
    }
    var onExit:()->Void={}
    var closing=false
    let gate=DispatchSemaphore(value:1)
    func start(_ engine:URL,_ file:URL) throws {
        wantsLayer=true
        layer?.backgroundColor=NSColor.black.cgColor
        layer?.contentsGravity = .resizeAspect
        autoresizingMask=[.width,.height]
        child.executableURL=engine
        child.arguments=[file.path]
        child.standardInput=input
        child.standardOutput=output
        child.standardError=FileHandle.nullDevice
        child.terminationHandler={ [weak self] _ in
            DispatchQueue.main.async{if let self=self,!self.closing { self.onExit() }}
        }
        try child.run()
        armCursor()
        let pipe=output.fileHandleForReading,gate=self.gate
        DispatchQueue.global(qos:.userInitiated).async{[weak self] in
            // This worker runs for an entire episode. Drain Foundation temporaries
            // per frame, even on EOF. Backpressure limits pending UI work to one image.
            while self != nil {
                guard let bytes=autoreleasepool(invoking:{ Self.readFrame(pipe) }) else{return}
                gate.wait()
                DispatchQueue.main.async{[weak self] in
                    defer{gate.signal()}
                    guard let self=self,!self.closing,let provider=CGDataProvider(data:bytes) else{return}
                    let info=CGBitmapInfo.byteOrder32Little.union(CGBitmapInfo(rawValue:CGImageAlphaInfo.premultipliedFirst.rawValue))
                    guard let image=CGImage(width:1920,height:1080,bitsPerComponent:8,bitsPerPixel:32,bytesPerRow:7680,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:info,provider:provider,decode:nil,shouldInterpolate:true,intent:.defaultIntent) else{return}
                    CATransaction.begin()
                    CATransaction.setDisableActions(true)
                    self.layer?.contents=image
                    CATransaction.commit()
                }
            }
        }
    }
    private static func readFrame(_ pipe:FileHandle)->CFData? {
        // Read directly into one allocation. FileHandle.read(upToCount:) can
        // create many autoreleased NSData chunks for a single 8 MB image.
        let count=1920*1080*4
        var data=Data(count:count)
        let complete=data.withUnsafeMutableBytes { (buffer:UnsafeMutableRawBufferPointer)->Bool in
            guard let base=buffer.baseAddress else{return false}
            var offset=0
            while offset<count {
                let n=Darwin.read(pipe.fileDescriptor,base.advanced(by:offset),count-offset)
                if n<0 && errno==EINTR {continue}
                guard n>0 else{return false}
                offset+=n
            }
            return true
        }
        return complete ? data as CFData : nil
    }
    override func updateTrackingAreas(){
        super.updateTrackingAreas()
        if let old=tracking{removeTrackingArea(old)}
        let area=NSTrackingArea(rect:.zero,options:[.activeInKeyWindow,.mouseMoved,.inVisibleRect],owner:self,userInfo:nil)
        addTrackingArea(area);tracking=area
    }
    func mouse(_ event:NSEvent,_ type:String){
        let p=convert(event.locationInWindow,from:nil)
        if type=="mouseMove",event.type == .mouseMoved,let last=lastPointer,
           abs(last.x-p.x)+abs(last.y-p.y)<3{return}
        lastPointer=p
        armCursor()
        let scale=min(bounds.width/1920,bounds.height/1080)
        guard scale>0,child.isRunning,!closing else{return}
        let x=Int((p.x-bounds.midX)/scale+960),y=Int((bounds.midY-p.y)/scale+540)
        let msg:[String:Any]=["type":type,"x":x,"y":y,"button":"left","clickCount":1]
        if var data=try? JSONSerialization.data(withJSONObject:msg){
            data.append(10)
            try? input.fileHandleForWriting.write(contentsOf:data)
        }
    }
    override func mouseMoved(with e:NSEvent){mouse(e,"mouseMove")}
    override func mouseDown(with e:NSEvent){mouse(e,"mouseDown")}
    override func mouseUp(with e:NSEvent){mouse(e,"mouseUp")}
    override func mouseDragged(with e:NSEvent){mouse(e,"mouseMove")}
    func stop(){
        closing=true
        cursorTimer?.invalidate()
        NSCursor.setHiddenUntilMouseMoves(false)
        try? input.fileHandleForWriting.close()
        removeFromSuperview()
        let process=child
        DispatchQueue.main.asyncAfter(deadline:.now()+1){if process.isRunning{process.terminate()}}
    }
}
