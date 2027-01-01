// swiftc -O tests/pairMotion8.swift -o /tmp/pair-motion
// pair-motion <first folder> <second folder> <new .mp4 file>
// No sound track. Inputs are 90 pairs of 576 by 480 unmodified browser crops.
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO

func pair(_ left: String, _ right: String, _ path: String) throws {
 let writer = try AVAssetWriter(outputURL: URL(fileURLWithPath:path), fileType:.mp4)
 let options:[String:Any] = [
  AVVideoCodecKey:AVVideoCodecType.h264,
  AVVideoWidthKey:1152,AVVideoHeightKey:480,
  AVVideoCompressionPropertiesKey:[
   AVVideoAverageBitRateKey:4_600_000,
   AVVideoMaxKeyFrameIntervalKey:15,
   AVVideoAllowFrameReorderingKey:false,
   AVVideoExpectedSourceFrameRateKey:30
  ]
 ]
 let vid = AVAssetWriterInput(mediaType:.video, outputSettings:options)
 vid.expectsMediaDataInRealTime = false
 let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:vid, sourcePixelBufferAttributes:[
  kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,
  kCVPixelBufferWidthKey as String:1152, kCVPixelBufferHeightKey as String:480
 ])
 writer.add(vid)
 writer.shouldOptimizeForNetworkUse = true
 precondition(writer.startWriting(),"Start \(String(describing:writer.error))")
 writer.startSession(atSourceTime:.zero)
 let cs=CGColorSpace(name:CGColorSpace.sRGB)!
 for i in 0..<90 {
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
   let ctx=CGContext(data:CVPixelBufferGetBaseAddress(buffer),width:1152,height:480,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(buffer),space:cs,bitmapInfo:CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue)!
   for (index,folder) in [left,right].enumerated() {
    let source=URL(fileURLWithPath:folder).appendingPathComponent(String(format:"%03d.png",i))
    guard let src=CGImageSourceCreateWithURL(source as CFURL,nil), let image=CGImageSourceCreateImageAtIndex(src,0,nil), image.width==576, image.height==480 else {fatalError("Missing or invalid \(source.path)")}
    ctx.draw(image,in:CGRect(x:index*576,y:0,width:576,height:480))
   }
   CVPixelBufferUnlockBaseAddress(buffer,[])
   precondition(adaptor.append(buffer,withPresentationTime:CMTime(value:Int64(i),timescale:30)),"Frame \(i) \(String(describing:writer.error))")
  }
 }
 writer.endSession(atSourceTime:CMTime(value:90,timescale:30))
 vid.markAsFinished()
 let sem=DispatchSemaphore(value:0)
 writer.finishWriting {sem.signal()}
 precondition(sem.wait(timeout:.now()+20) == .success && writer.status == .completed,"Finish \(String(describing:writer.error))")
 print(path)
}
let args=CommandLine.arguments
precondition(args.count==4)
try pair(args[1],args[2],args[3])
