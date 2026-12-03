// Contact sheets of a PDF (macOS, PDFKit): 6 pages per image, to check the layout at a glance.
// Usage: swift preview-pages.swift Guide.pdf out-dir
// Writes out-dir/sheet-1.jpg, sheet-2.jpg, … and prints their paths.
import AppKit
import PDFKit

let args = CommandLine.arguments
guard args.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
    print("Usage: swift preview-pages.swift Guide.pdf out-dir")
    exit(1)
}
let outDir = args[2]
try? FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)

let perSheet = 6, cols = 3
let pageW: CGFloat = 480, pageH: CGFloat = 679, gap: CGFloat = 12
print("pages: \(doc.pageCount)")

var sheet = 0
for start in stride(from: 0, to: doc.pageCount, by: perSheet) {
    sheet += 1
    let count = min(perSheet, doc.pageCount - start)
    let rows = Int(ceil(Double(count) / Double(cols)))
    let size = NSSize(width: CGFloat(cols) * (pageW + gap) + gap, height: CGFloat(rows) * (pageH + gap) + gap)
    let canvas = NSImage(size: size)
    canvas.lockFocus()
    NSColor(white: 0.55, alpha: 1).setFill()
    NSRect(origin: .zero, size: size).fill()
    for i in 0..<count {
        guard let page = doc.page(at: start + i) else { continue }
        let thumb = page.thumbnail(of: NSSize(width: pageW, height: pageH), for: .mediaBox)
        let col = i % cols, row = i / cols
        let x = gap + CGFloat(col) * (pageW + gap)
        let y = size.height - CGFloat(row + 1) * (pageH + gap)
        NSColor.white.setFill()
        NSRect(x: x, y: y, width: pageW, height: pageH).fill()
        thumb.draw(in: NSRect(x: x, y: y, width: pageW, height: pageH))
        let label = "\(start + i + 1)" as NSString
        label.draw(at: NSPoint(x: x + 6, y: y + 6), withAttributes: [.font: NSFont.boldSystemFont(ofSize: 16), .foregroundColor: NSColor.systemPink])
    }
    canvas.unlockFocus()
    let rep = NSBitmapImageRep(data: canvas.tiffRepresentation!)!
    let jpg = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.75])!
    let path = "\(outDir)/sheet-\(sheet).jpg"
    try! jpg.write(to: URL(fileURLWithPath: path))
    print(path)
}
