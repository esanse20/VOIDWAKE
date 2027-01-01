// Input is a sequence of real Chrome frames, 960 x 540 at 15 fps. No audio track.
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO

func reel(_ folder: String, _ total: Int, _ path: String) throws {
 let writer = try AVAssetWriter(outputURL: URL(fileURLWithPath:path), fileType:.mp4)
 let options:[String:Any] = [
  AVVideoCodecKey:AVVideoCodecType.h264,
  AVVideoWidthKey:960,AVVideoHeightKey:540,
  AVVideoCompressionPropertiesKey:[
   AVVideoAverageBitRateKey:1_350_000,
   AVVideoMaxKeyFrameIntervalKey:15,
   AVVideoAllowFrameReorderingKey:false,
   AVVideoExpectedSourceFrameRateKey:15
  ]
 ]
 let vid = AVAssetWriterInput(mediaType:.video, outputSettings:options)
 vid.expectsMediaDataInRealTime = false
 let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:vid, sourcePixelBufferAttributes:[
  kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,
  kCVPixelBufferWidthKey as String:960, kCVPixelBufferHeightKey as String:540
 ])
 writer.add(vid)
 writer.shouldOptimizeForNetworkUse = true
 precondition(writer.startWriting(),"Start \(String(describing:writer.error))")
 writer.startSession(atSourceTime:.zero)
 let cs=CGColorSpace(name:CGColorSpace.sRGB)!
 for i in 0..<total {
  autoreleasepool {
   let start=Date()
   while !vid.isReadyForMoreMediaData {
    precondition(Date().timeIntervalSince(start)<8 && writer.status == .writing,"Timed out \(String(describing:writer.error))")
    Thread.sleep(forTimeInterval:0.003)
   }
   var dest:CVPixelBuffer?
   precondition(CVPixelBufferPoolCreatePixelBuffer(nil,adaptor.pixelBufferPool!,&dest)==kCVReturnSuccess)
   let buffer=dest!
   CVPixelBufferLockBaseAddress(buffer,[])
   let ctx=CGContext(data:CVPixelBufferGetBaseAddress(buffer),width:960,height:540,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(buffer),space:cs,bitmapInfo:CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue)!
   do {
    let source=URL(fileURLWithPath:folder).appendingPathComponent(String(format:"%03d.jpg",i))
    guard let src=CGImageSourceCreateWithURL(source as CFURL,nil), let image=CGImageSourceCreateImageAtIndex(src,0,nil), image.width==960, image.height==540 else {fatalError("Missing or invalid \(source.path)")}
    ctx.draw(image,in:CGRect(x:0,y:0,width:960,height:540))
   }
   CVPixelBufferUnlockBaseAddress(buffer,[])
   precondition(adaptor.append(buffer,withPresentationTime:CMTime(value:Int64(i),timescale:15)),"Frame \(i) \(String(describing:writer.error))")
  }
 }
 writer.endSession(atSourceTime:CMTime(value:Int64(total),timescale:15))
 vid.markAsFinished()
 let sem=DispatchSemaphore(value:0)
 writer.finishWriting {sem.signal()}
 precondition(sem.wait(timeout:.now()+20) == .success && writer.status == .completed,"Finish \(String(describing:writer.error))")
 print(path)
}
let args=CommandLine.arguments
precondition(args.count==4)
try reel(args[1],Int(args[2])!,args[3])
