import CoreGraphics
import CoreText
import Foundation

struct Spec: Decodable {
  let out: String
  let text: String
  let font: String
  let size: Double
  let tracking: Double
  let skew: Double
  let pad: Int
}

let specs = try JSONDecoder().decode([Spec].self, from: FileHandle.standardInput.readDataToEndOfFile())
for spec in specs {
  let font = CTFontCreateWithName(spec.font as CFString, spec.size, nil)
  guard (CTFontCopyPostScriptName(font) as String) == spec.font else {
    FileHandle.standardError.write("Missing font \(spec.font)\n".data(using: .utf8)!)
    exit(1)
  }
  let text = NSAttributedString(string: spec.text, attributes: [
    NSAttributedString.Key(kCTFontAttributeName as String): font,
    NSAttributedString.Key(kCTKernAttributeName as String): spec.tracking,
    NSAttributedString.Key(kCTForegroundColorAttributeName as String): CGColor(gray: 1, alpha: 1),
  ])
  let line = CTLineCreateWithAttributedString(text)
  var ascent: CGFloat = 0, descent: CGFloat = 0
  let advance = CTLineGetTypographicBounds(line, &ascent, &descent, nil) - spec.tracking
  let slant = CGFloat(tan(spec.skew * .pi / 180))
  let width = Int(ceil(advance + slant * ascent)) + 2 * spec.pad
  let height = Int(ceil(ascent + descent)) + 2 * spec.pad
  let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width,
    space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
  ctx.setFillColor(gray: 0, alpha: 1)
  ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
  ctx.textMatrix = CGAffineTransform(a: 1, b: 0, c: slant, d: 1, tx: 0, ty: 0)
  ctx.textPosition = CGPoint(x: CGFloat(spec.pad), y: CGFloat(spec.pad) + descent)
  CTLineDraw(line, ctx)
  var header = [UInt32(width), UInt32(height)]
  var data = Data(bytes: &header, count: 8)
  data.append(Data(bytes: ctx.data!, count: width * height))
  try data.write(to: URL(fileURLWithPath: spec.out))
}
