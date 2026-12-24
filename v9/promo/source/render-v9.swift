import Foundation
import AppKit
import AVFoundation
import CoreText
import CoreVideo
import ImageIO
import UniformTypeIdentifiers

// Usage: render-v9 REPO_ROOT CONFIG_JSON OUTPUT_MP4 EXISTING_TRAILER_MP4 POSTER_JPG
struct Shot: Decodable { let image: String; let seconds: Double; let title: String; let subtitle: String; let lead: [String]; let trail: [String] }
struct Trailer: Decodable { let language: String; let title: String; let kicker: String; let scenes: [Shot]; let endSeconds: Double }
let args = CommandLine.arguments
guard args.count == 6 else { fatalError("Usage: render-v9 REPO_ROOT CONFIG_JSON OUTPUT_MP4 EXISTING_TRAILER_MP4 POSTER_JPG") }
let root = URL(fileURLWithPath: args[1])
let config = try JSONDecoder().decode(Trailer.self, from: Data(contentsOf: URL(fileURLWithPath:args[2])))
let out = URL(fileURLWithPath:args[3])
let score = URL(fileURLWithPath:args[4])
let poster = URL(fileURLWithPath:args[5])
let silent = out.deletingPathExtension().appendingPathExtension("silent.mp4")
let fm = FileManager.default
for file in [silent,out,poster] { if fm.fileExists(atPath:file.path) { try fm.removeItem(at:file) } }
let width=1280, height=720, fps=24
let W=CGFloat(width), H=CGFloat(height)
let cs=CGColorSpaceCreateDeviceRGB()
func rgba(_ r:CGFloat,_ g:CGFloat,_ b:CGFloat,_ a:CGFloat=1)->CGColor{CGColor(red:r,green:g,blue:b,alpha:a)}
let gold=NSColor(calibratedRed:0.93,green:0.72,blue:0.34,alpha:1)
let cream=NSColor(calibratedRed:0.96,green:0.91,blue:0.80,alpha:1)
let dim=NSColor(calibratedRed:0.79,green:0.69,blue:0.53,alpha:1)
let fonts=root.appendingPathComponent("v9/fonts")
for name in ["Cinzel-700-normal.ttf","EB-Garamond-400-normal.ttf","EB-Garamond-600-normal.ttf","NotoSansHebrew-variable.ttf","NotoSansArabic-variable.ttf"] {
    CTFontManagerRegisterFontsForURL(fonts.appendingPathComponent(name) as CFURL,.process,nil)
}
func image(_ url:URL)throws->CGImage {
    guard let src=CGImageSourceCreateWithURL(url as CFURL,nil),let img=CGImageSourceCreateImageAtIndex(src,0,nil) else { throw NSError(domain:"MANNA trailer",code:1,userInfo:[NSLocalizedDescriptionKey:"Cannot open \(url.path)"]) }
    return img
}
let images=try config.scenes.map { shot in try image(root.appendingPathComponent("v9/assets/social/gallery/\(config.language)-\(shot.image).jpg")) }
let logo=try image(root.appendingPathComponent("v9/assets/icons/icon-512.png"))
let brandWord=try image(root.appendingPathComponent("v9/promo/source/wordmark-transparent.png"))
let counts=config.scenes.map{Int(($0.seconds*Double(fps)).rounded())}+[Int((config.endSeconds*Double(fps)).rounded())]
let total=counts.reduce(0,+)
let duration=Double(total)/Double(fps)
guard duration < 30 else { fatalError("Trailer must be under 30 seconds") }
var starts=[0];for n in counts.dropLast() { starts.append(starts.last!+n) }
let brandFont="Cinzel-Bold"
let rtl=config.language=="he"||config.language=="ar"
let headingFont=config.language=="he" ? "NotoSansHebrew-Bold" : config.language=="ar" ? "NotoSansArabic-Bold" : "Cinzel-Bold"
let bodyFont=config.language=="he" ? "NotoSansHebrew-Regular" : config.language=="ar" ? "NotoSansArabic-Regular" : "EBGaramond-Regular"
func font(_ name:String,_ size:CGFloat)->NSFont { NSFont(name:name,size:size) ?? NSFont.systemFont(ofSize:size,weight:.semibold) }
func text(_ s:String, _ rect:CGRect, _ size:CGFloat, _ name:String, _ c:NSColor, align:NSTextAlignment = .center, kern:CGFloat=0, forceLTR:Bool=false) {
    let p=NSMutableParagraphStyle();p.alignment=align;p.baseWritingDirection=(rtl && !forceLTR) ? .rightToLeft:.leftToRight;p.lineBreakMode = .byClipping
    var f=font(name,size)
    var a:[NSAttributedString.Key:Any]=[.font:f,.foregroundColor:c,.paragraphStyle:p,.kern:kern]
    let maxWidth=rect.width
    while (s as NSString).size(withAttributes:a).width>maxWidth && f.pointSize>13 { f=font(name,f.pointSize-1); a[.font]=f }
    (s as NSString).draw(in:rect,withAttributes:a)
}
func fill(_ ctx:CGContext,_ rect:CGRect,_ color:CGColor){ctx.setFillColor(color);ctx.fill(rect)}
func gradient(_ ctx:CGContext,_ colors:[CGColor],_ locations:[CGFloat],_ start:CGPoint,_ end:CGPoint){
    let gr=CGGradient(colorsSpace:cs,colors:colors as CFArray,locations:locations)!
    ctx.drawLinearGradient(gr,start:start,end:end,options:[])
}
func imageRect(_ i:CGImage,_ bounds:CGRect,_ scale:CGFloat=1,fill:Bool=false)->CGRect {
    let ratio=fill ? max(bounds.width/CGFloat(i.width),bounds.height/CGFloat(i.height)):min(bounds.width/CGFloat(i.width),bounds.height/CGFloat(i.height))
    let w=CGFloat(i.width)*ratio*scale, h=CGFloat(i.height)*ratio*scale
    return CGRect(x:bounds.midX-w/2,y:bounds.midY-h/2,width:w,height:h)
}
func rounded(_ ctx:CGContext,_ rect:CGRect,_ radius:CGFloat,_ color:CGColor){
    ctx.setFillColor(color);ctx.addPath(CGPath(roundedRect:rect,cornerWidth:radius,cornerHeight:radius,transform:nil));ctx.fillPath()
}
func smooth(_ time:CGFloat,_ start:CGFloat,_ length:CGFloat)->CGFloat{
    let p=max(0,min(1,(time-start)/length));return p*p*(3-2*p)
}
func animatedText(_ ctx:CGContext,_ s:String,_ rect:CGRect,_ size:CGFloat,_ name:String,_ c:NSColor,_ time:CGFloat,_ begin:CGFloat,_ length:CGFloat,_ rise:CGFloat=13,forceLTR:Bool=false){
    let a=smooth(time,begin,length)
    if a<=0{return}
    ctx.saveGState()
    ctx.setAlpha(a)
    ctx.addPath(CGPath(rect:rect.insetBy(dx:-4,dy:-6),transform:nil));ctx.clip()
    text(s,rect.offsetBy(dx:0,dy:-rise*(1-a)),size,name,c,forceLTR:forceLTR)
    ctx.restoreGState()
}
func tag(_ ctx:CGContext,_ lines:[String],_ x:CGFloat,_ time:CGFloat,_ begin:CGFloat){
    guard lines.count==2 else{return}
    let a=smooth(time,begin,0.36);if a<=0{return}
    let r=CGRect(x:x,y:308,width:132,height:88)
    let offset=(rtl ? 1.0 : -1.0)*12*(1-a)
    ctx.saveGState();ctx.setAlpha(a)
    // A gold rule grows in as the supporting information appears.
    fill(ctx,CGRect(x:r.midX-30*a,y:r.maxY-3,width:60*a,height:2),rgba(0.92,0.72,0.34))
    text(lines[0],CGRect(x:r.minX+offset,y:r.minY+31,width:r.width,height:48),lines[0].allSatisfy{$0.isNumber} ? 38:24,headingFont,gold,forceLTR:lines[0].allSatisfy{$0.isNumber})
    text(lines[1],CGRect(x:r.minX+offset,y:r.minY,width:r.width,height:34),16,bodyFont,cream)
    ctx.restoreGState()
}
var backgrounds:[Int:CGImage]=[:],held:[Int:CGImage]=[:]
func drawBackdrop(_ ctx:CGContext,_ shot:Int){
    let all=CGRect(x:0,y:0,width:W,height:H)
    let photo=images[shot<images.count ? shot:0]
    fill(ctx,all,rgba(0.09,0.055,0.032))
    ctx.saveGState();ctx.setAlpha(0.19);ctx.interpolationQuality = .high
    ctx.draw(photo,in:imageRect(photo,all,1.04,fill:true));ctx.restoreGState()
    gradient(ctx,[rgba(0.04,0.026,0.017,0.82),rgba(0.19,0.115,0.055,0.35),rgba(0.035,0.019,0.010,0.72)],[0,0.55,1],CGPoint(x:0,y:0),CGPoint(x:W,y:H))
    if shot<images.count {
        let rect=imageRect(photo,CGRect(x:22,y:100,width:W-44,height:H-116),0.99)
        rounded(ctx,rect.insetBy(dx:-4,dy:-4),8,rgba(0.92,0.72,0.34,0.6))
        ctx.saveGState();ctx.addPath(CGPath(roundedRect:rect,cornerWidth:4,cornerHeight:4,transform:nil));ctx.clip()
        ctx.draw(photo,in:rect);ctx.restoreGState()
        fill(ctx,CGRect(x:0,y:0,width:W,height:86),rgba(0.11,0.066,0.037,1))
        fill(ctx,CGRect(x:0,y:86,width:W,height:2),rgba(0.86,0.64,0.29,0.85))
    }else{
        gradient(ctx,[rgba(0.06,0.034,0.018,0.62),rgba(0.04,0.024,0.013,0.35),rgba(0.06,0.034,0.018,0.58)],[0,0.5,1],CGPoint(x:0,y:0),CGPoint(x:0,y:H))
    }
}
func render(_ ctx:CGContext,_ shot:Int,_ progress:CGFloat){
    let all=CGRect(x:0,y:0,width:W,height:H)
    let elapsed=progress*CGFloat(counts[shot]-1)/CGFloat(fps)
    if let cached=held[shot],elapsed>=1.15 {
        ctx.draw(cached,in:all)
    }else{
        let target:CGContext
        if elapsed>=1.15 {target=pixelContext(nil,width*4)}else{target=ctx}
        if backgrounds[shot]==nil {
            let base=pixelContext(nil,width*4);drawBackdrop(base,shot);backgrounds[shot]=base.makeImage()!
        }
        target.draw(backgrounds[shot]!,in:all)
        let ns=NSGraphicsContext(cgContext:target,flipped:false)
        NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=ns
        if shot<images.count {
            let scene=config.scenes[shot]
            if rtl {
                target.draw(logo,in:CGRect(x:W-78,y:18,width:51,height:51))
                text("MANNA",CGRect(x:W-237,y:28,width:150,height:31),23,brandFont,gold,align:.right,kern:1,forceLTR:true)
                fill(target,CGRect(x:W-245,y:16,width:1,height:53),rgba(0.86,0.64,0.29,0.5))
                animatedText(target,scene.title,CGRect(x:100,y:34,width:W-370,height:50),29,headingFont,cream,elapsed,0.03,0.35)
                animatedText(target,scene.subtitle,CGRect(x:100,y:2,width:W-370,height:36),19,bodyFont,dim,elapsed,0.22,0.34)
                text(String(format:"%02d / %02d",shot+1,images.count),CGRect(x:17,y:29,width:78,height:24),15,"HelveticaNeue-Medium",gold,forceLTR:true)
            }else{
                target.draw(logo,in:CGRect(x:27,y:18,width:51,height:51))
                text("MANNA",CGRect(x:87,y:28,width:150,height:31),23,brandFont,gold,align:.left,kern:1,forceLTR:true)
                fill(target,CGRect(x:245,y:16,width:1,height:53),rgba(0.86,0.64,0.29,0.5))
                animatedText(target,scene.title,CGRect(x:257,y:38,width:W-348,height:41),31,headingFont,cream,elapsed,0.03,0.35)
                animatedText(target,scene.subtitle,CGRect(x:257,y:8,width:W-348,height:29),22,bodyFont,dim,elapsed,0.22,0.34)
                text(String(format:"%02d / %02d",shot+1,images.count),CGRect(x:W-95,y:29,width:78,height:24),15,"HelveticaNeue-Medium",gold,forceLTR:true)
            }
            // Supporting labels sit beside the original screenshot, never over controls.
            tag(target,scene.lead,rtl ? W-144:12,elapsed,0.38)
            tag(target,scene.trail,rtl ? 12:W-144,elapsed,0.6)
        }else{
            // A clean title card, not an imitation install control or hard-coded link.
            let emblem=smooth(elapsed,0,0.4)
            target.saveGState();target.setAlpha(emblem)
            target.draw(logo,in:CGRect(x:W/2-57,y:462-12*(1-emblem),width:114,height:114));target.restoreGState()
            target.saveGState();target.setAlpha(smooth(elapsed,0.14,0.48));target.draw(brandWord,in:CGRect(x:W/2-244,y:342,width:488,height:104));target.restoreGState()
            let rule=smooth(elapsed,0.32,0.48)
            fill(target,CGRect(x:W/2-170*rule,y:316,width:340*rule,height:2),rgba(0.92,0.72,0.34,0.9))
            animatedText(target,config.title,CGRect(x:90,y:228,width:W-180,height:80),39,headingFont,cream,elapsed,0.34,0.42)
            animatedText(target,config.kicker,CGRect(x:90,y:165,width:W-180,height:55),25,bodyFont,dim,elapsed,0.58,0.4)
        }
        NSGraphicsContext.restoreGraphicsState()
        if elapsed>=1.15{let img=target.makeImage()!;held[shot]=img;ctx.draw(img,in:all)}
    }
    if shot<images.count{
        let width=W*CGFloat(starts[shot]+Int(progress*CGFloat(counts[shot])))/CGFloat(total)
        fill(ctx,CGRect(x:rtl ? W-width:0,y:0,width:width,height:3),rgba(0.92,0.72,0.34))
    }
}
func pixelContext(_ ptr:UnsafeMutableRawPointer?,_ bytes:Int)->CGContext {
    CGContext(data:ptr,width:width,height:height,bitsPerComponent:8,bytesPerRow:bytes,space:cs,bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue|CGBitmapInfo.byteOrder32Little.rawValue)!
}
let writer=try AVAssetWriter(outputURL:silent,fileType:.mp4)
let input=AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:width,AVVideoHeightKey:height,AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:5_200_000,AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel,AVVideoExpectedSourceFrameRateKey:fps]])
input.expectsMediaDataInRealTime=false
let adaptor=AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:width,kCVPixelBufferHeightKey as String:height,kCVPixelBufferCGImageCompatibilityKey as String:true,kCVPixelBufferCGBitmapContextCompatibilityKey as String:true])
guard writer.canAdd(input) else { fatalError("Unable to create H.264 writer") }
writer.add(input);guard writer.startWriting() else { fatalError(writer.error?.localizedDescription ?? "writer failed") };writer.startSession(atSourceTime:.zero)
for frame in 0..<total {
    autoreleasepool {
        while !input.isReadyForMoreMediaData { if writer.status == .failed { fatalError(writer.error!.localizedDescription) };Thread.sleep(forTimeInterval:0.01) }
        var pb:CVPixelBuffer?
        guard let pool=adaptor.pixelBufferPool,CVPixelBufferPoolCreatePixelBuffer(nil,pool,&pb)==kCVReturnSuccess,let buffer=pb else { fatalError("pixel buffer allocation failed") }
        CVPixelBufferLockBaseAddress(buffer,[])
        let ctx=pixelContext(CVPixelBufferGetBaseAddress(buffer),CVPixelBufferGetBytesPerRow(buffer))
        let shot=starts.lastIndex(where:{$0<=frame})!
        let progress=CGFloat(frame-starts[shot])/CGFloat(max(1,counts[shot]-1))
        render(ctx,shot,progress)
        // Short final fade; retain the clean title card long enough to read.
        if frame<8 { fill(ctx,CGRect(x:0,y:0,width:W,height:H),rgba(0.04,0.023,0.012,1-CGFloat(frame)/8)) }
        if frame>=total-10 { fill(ctx,CGRect(x:0,y:0,width:W,height:H),rgba(0.04,0.023,0.012,CGFloat(frame-total+10)/10)) }
        CVPixelBufferUnlockBaseAddress(buffer,[])
        guard adaptor.append(buffer,withPresentationTime:CMTime(value:Int64(frame),timescale:Int32(fps))) else { fatalError(writer.error?.localizedDescription ?? "append failed") }
    }
    if frame%72==0 { print("Rendered \(frame)/\(total) frames") }
}
input.markAsFinished();writer.endSession(atSourceTime:CMTime(value:Int64(total),timescale:Int32(fps)))
let done=DispatchSemaphore(value:0);writer.finishWriting{done.signal()};done.wait()
guard writer.status == .completed else { fatalError(writer.error?.localizedDescription ?? "Video failed") }
// Mux only the existing local trailer recording; no new audio is generated.
let v=AVURLAsset(url:silent),a=AVURLAsset(url:score)
let composition=AVMutableComposition()
let range=CMTimeRange(start:.zero,duration:CMTime(seconds:duration,preferredTimescale:600))
try composition.addMutableTrack(withMediaType:.video,preferredTrackID:kCMPersistentTrackID_Invalid)!.insertTimeRange(range,of:v.tracks(withMediaType:.video)[0],at:.zero)
try composition.addMutableTrack(withMediaType:.audio,preferredTrackID:kCMPersistentTrackID_Invalid)!.insertTimeRange(range,of:a.tracks(withMediaType:.audio)[0],at:.zero)
let export=AVAssetExportSession(asset:composition,presetName:AVAssetExportPresetPassthrough)!
export.outputURL=out;export.outputFileType = .mp4;export.shouldOptimizeForNetworkUse=true;export.timeRange=range
let mux=DispatchSemaphore(value:0);export.exportAsynchronously{mux.signal()};mux.wait()
guard export.status == .completed else { fatalError(export.error?.localizedDescription ?? "Mux failed") }
try fm.removeItem(at:silent)
// Render an un-faded end card as the video poster.
let posterCtx=pixelContext(nil,width*4);render(posterCtx,images.count,0.5)
let imageOut=posterCtx.makeImage()!
let dest=CGImageDestinationCreateWithURL(poster as CFURL,UTType.jpeg.identifier as CFString,1,nil)!
CGImageDestinationAddImage(dest,imageOut,[kCGImageDestinationLossyCompressionQuality:0.94] as CFDictionary)
guard CGImageDestinationFinalize(dest) else { fatalError("Poster failed") }
let result=AVURLAsset(url:out)
print("Wrote \(out.path), \(CMTimeGetSeconds(result.duration))s, audio=\(result.tracks(withMediaType:.audio).count), poster=\(poster.path)")
