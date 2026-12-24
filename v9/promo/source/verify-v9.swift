import Foundation
import AVFoundation
import CryptoKit
import CoreMedia
import ImageIO
import UniformTypeIdentifiers
guard CommandLine.arguments.count == 4 else { fatalError("Usage: verify-v9 OLD_MOVIE NEW_MOVIE FRAME_DIRECTORY") }
let old = AVURLAsset(url:URL(fileURLWithPath:CommandLine.arguments[1]))
let new = AVURLAsset(url:URL(fileURLWithPath:CommandLine.arguments[2]))
let folder=URL(fileURLWithPath:CommandLine.arguments[3])
try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
func audioFingerprint(_ asset:AVURLAsset)throws->(String,Int){
 let track=asset.tracks(withMediaType:.audio).first!
 let reader=try AVAssetReader(asset:asset);let stream=AVAssetReaderTrackOutput(track:track,outputSettings:nil)
 reader.add(stream);guard reader.startReading() else {fatalError("Cannot read existing audio")}
 var hash=SHA256(),n=0
 while let sample=stream.copyNextSampleBuffer(){if let buf=CMSampleBufferGetDataBuffer(sample){
   let len=CMBlockBufferGetDataLength(buf);var bytes=Data(count:len)
   bytes.withUnsafeMutableBytes{_ = CMBlockBufferCopyDataBytes(buf,atOffset:0,dataLength:len,destination:$0.baseAddress!)}
   hash.update(data:bytes);n+=len
 }}
 guard reader.status == .completed else {fatalError("Audio stream read failed")}
 return(hash.finalize().map{String(format:"%02x",$0)}.joined(),n)
}
let a=try audioFingerprint(old),b=try audioFingerprint(new)
guard a.0==b.0,a.1==b.1 else{fatalError("Audio stream differs: \(a) \(b)")}
let v=new.tracks(withMediaType:.video).first!
guard v.naturalSize.width==1280,v.naturalSize.height==720,abs(CMTimeGetSeconds(new.duration)-28)<0.05 else{fatalError("Wrong video geometry/duration")}
let gen=AVAssetImageGenerator(asset:new);gen.appliesPreferredTrackTransform=true
for (i,sec) in [1.5,10.5,25.5,27.0].enumerated(){
 let image=try gen.copyCGImage(at:CMTime(seconds:sec,preferredTimescale:600),actualTime:nil)
 let file=folder.appendingPathComponent("frame-\(i).jpg")
 let dest=CGImageDestinationCreateWithURL(file as CFURL,UTType.jpeg.identifier as CFString,1,nil)!
 CGImageDestinationAddImage(dest,image,[kCGImageDestinationLossyCompressionQuality:0.9] as CFDictionary);CGImageDestinationFinalize(dest)
}
print("28s · 1280×720 · \(v.nominalFrameRate) fps · exact compressed audio SHA256 \(a.0) (\(a.1) bytes)")
