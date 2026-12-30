// From the repo root on macOS, compile and run with
// swiftc -O macOS/Desktop/Screen.swift tools/frame-memory/main.swift -o /tmp/frame-memory && /tmp/frame-memory
import Cocoa
import Darwin
func footprint()->UInt64 {
 var info=task_vm_info_data_t()
 var count=mach_msg_type_number_t(MemoryLayout.size(ofValue:info)/4)
 let result=withUnsafeMutablePointer(to:&info){ptr in
  ptr.withMemoryRebound(to:integer_t.self,capacity:Int(count)){task_info(mach_task_self_,task_flavor_t(TASK_VM_INFO),$0,&count)}
 }
 precondition(result==KERN_SUCCESS)
 return info.phys_footprint/1048576
}
if CommandLine.arguments.count>1 {
 var frame=Data(repeating:73,count:1920*1080*4)
 for i in 0..<1200 {
  frame[0]=UInt8(truncatingIfNeeded:i)
  try FileHandle.standardOutput.write(contentsOf:frame)
 }
 // A truncated final frame must never replace the last complete image.
 frame[0]=0
 try FileHandle.standardOutput.write(contentsOf:frame.prefix(1024))
 exit(0)
}
let app=NSApplication.shared
let view=CinemaScreen(frame:NSRect(x:0,y:0,width:960,height:540))
try view.start(URL(fileURLWithPath:CommandLine.arguments[0]),URL(fileURLWithPath:"/tmp/frames"))
var peak:UInt64=0
let start=Date()
let timer=Timer.scheduledTimer(withTimeInterval:0.05,repeats:true){_ in
 let mem=footprint()
 peak=max(peak,mem)
 if mem>384 || Date().timeIntervalSince(start)>60{print("safety cutoff",mem);view.stop();exit(2)}
 if !view.child.isRunning {
  guard view.child.terminationStatus==0,
        let contents=view.layer?.contents,
        let data=(contents as! CGImage).dataProvider?.data,
        CFDataGetBytePtr(data)[0]==UInt8(truncatingIfNeeded:1199) else{exit(1)}
  print("PASS 1200 frames and partial EOF, sampled peak MiB",peak)
  exit(0)
 }
}
app.run()
