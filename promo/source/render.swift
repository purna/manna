import Foundation
import AppKit
import AVFoundation
import ImageIO
import UniformTypeIdentifiers

let root = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])
let width = 1280, height = 720, fps = 24
// 3.5s per story shot, 6s for the final battle shot = 20s
let shotFrameCounts = [3.5,3.5,3.5,3.5,6].map { Int($0*Double(fps)) }
let shotStarts: [Int] = {
    var starts: [Int] = [], acc = 0
    for c in shotFrameCounts { starts.append(acc); acc += c }
    return starts
}()
let totalFrames = shotFrameCounts.reduce(0, +)
let images: [CGImage] = ["shot1","shot2","shot3","shot4","shot5"].map {
    let image = NSImage(contentsOf: root.appendingPathComponent($0 + ".png"))!
    return image.cgImage(forProposedRect: nil, context: nil, hints: nil)!
}
func color(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1) -> CGColor {
    CGColor(red:r,green:g,blue:b,alpha:a)
}
func label(_ s: String, x: CGFloat, y: CGFloat, size: CGFloat, font: String, tint: NSColor, center: Bool = false, spacing: CGFloat = 0) {
    let f = NSFont(name:font,size:size) ?? NSFont.systemFont(ofSize:size)
    let attr: [NSAttributedString.Key:Any] = [.font:f,.foregroundColor:tint,.kern:spacing]
    let str = NSAttributedString(string:s,attributes:attr)
    let sz = str.size()
    str.draw(at:NSPoint(x:center ? (CGFloat(width)-sz.width)/2 : x,y:y))
}
let gold = NSColor(calibratedRed:0.97,green:0.79,blue:0.43,alpha:1)
let ivory = NSColor(calibratedRed:1,green:0.95,blue:0.85,alpha:1)
let titles = ["Follow the pillar", "Lead the tribes", "Raise the camp", "Chart the journey"]
let subs = ["A living journey through the wilderness.", "Build the camp. Keep the tribes moving.",
            "Tabernacle, tents, and defenses.", "Stations from the Red Sea to Sinai."]
try FileManager.default.createDirectory(at:output,withIntermediateDirectories:true)
for frame in 0..<totalFrames {
    autoreleasepool {
        let ctx = CGContext(data:nil,width:width,height:height,bitsPerComponent:8,bytesPerRow:width*4,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        var shot = 0
        for i in 0..<5 where frame >= shotStarts[i] { shot = i }
        let local = frame - shotStarts[shot]
        let count = shotFrameCounts[shot]
        let t = Double(local)/Double(count-1)
        let image = images[shot]
        let zoom = 1.025 + 0.075 * (shot == 2 ? 1-t : t)
        let scale = max(Double(width)/Double(image.width),Double(height)/Double(image.height))*zoom
        let w = Double(image.width)*scale, h = Double(image.height)*scale
        let offset = (t-0.5) * (shot == 1 ? 30 : -24)
        ctx.interpolationQuality = .high
        ctx.draw(image,in:CGRect(x:(Double(width)-w)/2+offset,y:(Double(height)-h)/2,width:w,height:h))
        let grad = CGGradient(colorsSpace:CGColorSpaceCreateDeviceRGB(),colors:[color(0.05,0.025,0.012,0.80),color(0.06,0.03,0.01,0.30),color(0,0,0,0)] as CFArray,locations:[0,0.48,1])!
        ctx.drawLinearGradient(grad,start:CGPoint(x:0,y:0),end:CGPoint(x:0,y:height),options:[])
        if shot == 4 {
            // Final shot shows the battle screen clean first; the wordmark block fades in later.
            let endReveal = min(1, max(0, (t-0.45)/0.35))
            if endReveal > 0 {
                let endGrad = CGGradient(colorsSpace:CGColorSpaceCreateDeviceRGB(),colors:[color(0.02,0.01,0.005,0.94),color(0.03,0.015,0.005,0.62),color(0.02,0.01,0.005,0.22)] as CFArray,locations:[0,0.52,1])!
                ctx.setAlpha(endReveal)
                ctx.drawLinearGradient(endGrad,start:CGPoint(x:0,y:0),end:CGPoint(x:0,y:height),options:[])
                ctx.setAlpha(1)
            }
        }
        let ns = NSGraphicsContext(cgContext:ctx,flipped:false)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = ns
        let reveal = shot == 4 ? min(1, max(0, (t-0.45)/0.35)) : min(1,t*5)
        ctx.setAlpha(reveal)
        if shot < 4 {
            label("MANNA   /   WILDERNESS STRATEGY",x:70,y:649,size:14,font:"HelveticaNeue-Medium",tint:gold,spacing:2)
            ctx.setFillColor(color(0.97,0.79,0.43))
            ctx.fill(CGRect(x:72,y:179,width:58,height:2))
            label(titles[shot],x:68,y:103,size:58,font:"Georgia-Bold",tint:ivory)
            label(subs[shot],x:72,y:64,size:24,font:"HelveticaNeue",tint:ivory)
        } else {
            label("A BIBLICAL STRATEGY GAME",x:0,y:482,size:16,font:"HelveticaNeue-Medium",tint:gold,center:true,spacing:3)
            label("MANNA",x:0,y:320,size:112,font:"Georgia-Bold",tint:gold,center:true,spacing:9)
            ctx.setFillColor(color(0.97,0.79,0.43))
            ctx.fill(CGRect(x:490,y:306,width:300,height:2))
            label("Forty Years in the Wilderness",x:0,y:248,size:32,font:"Georgia",tint:ivory,center:true)
            label("purna.github.io/manna",x:0,y:108,size:19,font:"HelveticaNeue-Medium",tint:gold,center:true,spacing:1)
        }
        NSGraphicsContext.restoreGraphicsState()
        ctx.setAlpha(1)
        let edge = min(1, min(Double(local)/8,Double(count-1-local)/8))
        if edge < 1 {
            ctx.setFillColor(color(0,0,0,1-edge))
            ctx.fill(CGRect(x:0,y:0,width:width,height:height))
        }
        let imageOut = ctx.makeImage()!
        let path = output.appendingPathComponent(String(format:"frame-%04d.jpg",frame))
        let dest = CGImageDestinationCreateWithURL(path as CFURL,UTType.jpeg.identifier as CFString,1,nil)!
        CGImageDestinationAddImage(dest,imageOut,[kCGImageDestinationLossyCompressionQuality:0.94] as CFDictionary)
        CGImageDestinationFinalize(dest)
    }
    if frame % 120 == 0 { print("Rendering shot \(frame/120+1)") }
}
