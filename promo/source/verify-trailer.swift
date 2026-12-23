import Foundation
import AVFoundation
import CoreMedia
import ImageIO
import UniformTypeIdentifiers
guard CommandLine.arguments.count == 3 else { fatalError("Usage: verify-trailer MOVIE OUTPUT_DIRECTORY") }
let out=URL(fileURLWithPath:CommandLine.arguments[2]);try FileManager.default.createDirectory(at:out,withIntermediateDirectories:true)
let url=URL(fileURLWithPath:CommandLine.arguments[1])
let asset=AVURLAsset(url:url)
let video=asset.tracks(withMediaType:.video).first!
let audio=asset.tracks(withMediaType:.audio).first!
let gen=AVAssetImageGenerator(asset:asset);gen.appliesPreferredTrackTransform=true
gen.requestedTimeToleranceBefore = .zero;gen.requestedTimeToleranceAfter = .zero
for (i,sec) in [0.2,0.55,1.3,4.5,7.5,10.7,13.3,15.8,19.0,22.2,25.0,26.0].enumerated(){
 let frame=try gen.copyCGImage(at:CMTime(seconds:sec,preferredTimescale:600),actualTime:nil)
 let p=out.appendingPathComponent("frame-\(i).jpg")
 let d=CGImageDestinationCreateWithURL(p as CFURL,UTType.jpeg.identifier as CFString,1,nil)!
 CGImageDestinationAddImage(d,frame,[kCGImageDestinationLossyCompressionQuality:0.87] as CFDictionary);CGImageDestinationFinalize(d)
}
let reader=try AVAssetReader(asset:asset)
let transfer=AVAssetReaderTrackOutput(track:audio,outputSettings:[AVFormatIDKey:kAudioFormatLinearPCM,AVLinearPCMBitDepthKey:16,AVLinearPCMIsFloatKey:false,AVLinearPCMIsBigEndianKey:false,AVLinearPCMIsNonInterleaved:false])
reader.add(transfer);reader.startReading()
var n=0, peak=0.0, squares=0.0, clipping=0
var excerpt=Data()
while let sample=transfer.copyNextSampleBuffer(){
 guard let buf=CMSampleBufferGetDataBuffer(sample) else{continue}
 let length=CMBlockBufferGetDataLength(buf)
 var data=Data(count:length);data.withUnsafeMutableBytes{_ = CMBlockBufferCopyDataBytes(buf,atOffset:0,dataLength:length,destination:$0.baseAddress!)}
 if excerpt.count<44100*2*6 {excerpt.append(data)}
 data.withUnsafeBytes{raw in for v in raw.bindMemory(to:Int16.self){let x=abs(Double(v)/32768);peak=max(peak,x);squares+=x*x;n+=1;if x>=0.999{clipping+=1}}}
}
let fmt=audio.formatDescriptions.first as! CMAudioFormatDescription
let desc=CMAudioFormatDescriptionGetStreamBasicDescription(fmt)!.pointee
// Build a WAV snippet from the decoded PCM, for an independent mix review.
var wav=Data()
func str(_ s:String){wav.append(Data(s.utf8))}
func u16(_ i:UInt16){var v=i.littleEndian;withUnsafeBytes(of:&v){wav.append(contentsOf:$0)}}
func u32(_ i:UInt32){var v=i.littleEndian;withUnsafeBytes(of:&v){wav.append(contentsOf:$0)}}
let chans=UInt16(desc.mChannelsPerFrame),rate=UInt32(desc.mSampleRate)
str("RIFF");u32(UInt32(excerpt.count+36));str("WAVEfmt ");u32(16);u16(1);u16(chans);u32(rate);u32(rate*UInt32(chans)*2);u16(chans*2);u16(16);str("data");u32(UInt32(excerpt.count));wav.append(excerpt)
try wav.write(to:out.appendingPathComponent("mix-preview.wav"))
print("Duration \(CMTimeGetSeconds(asset.duration))s; dimensions \(video.naturalSize); FPS \(video.nominalFrameRate); audio sampling \(rate) Hz and \(chans) channels; \(n) samples decoded, peak \(peak), RMS \(sqrt(squares/Double(n))), clipped samples \(clipping). Reader status \(reader.status.rawValue)")

guard abs(CMTimeGetSeconds(asset.duration)-28)<0.05, video.naturalSize.width == 1280, video.naturalSize.height == 720, n>1200000, clipping==0, reader.status == .completed else { fatalError("Trailer validation failed") }
