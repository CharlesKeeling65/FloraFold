import Foundation

// A share contains exactly one file. No destination path or executable script
// is ever accepted from a web page by this interface.
actor FileExport {
  private struct Request: Decodable {
    let op: String
    let format: String?
    let title: String?
    let bytes: Int?
    let start: Int?
    let data: String?
  }
  enum Failure: Error { case invalid, interrupted, busy }
  private struct Transfer {
    let url: URL
    let format: String
    let count: Int
    let stream: FileHandle
    var written = 0
  }
  private var current: Transfer?
  private var shared: URL?
  private let limits = [
    "florafold": 134_217_728,
    "flower.json": 200_000, "png": 16_777_216, "html": 16_777_216,
    "mp4": 67_108_864, "webm": 67_108_864,
  ]
  private func discard() {
    if let active = current {
      try? active.stream.close()
      try? FileManager.default.removeItem(at: active.url.deletingLastPathComponent())
      current = nil
    }
  }
  func complete(_ file: URL) {
    guard shared == file else { return }
    try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
    shared = nil
  }
  func stop() { discard() }
  func receive(_ text: String) throws -> URL? {
    guard text.utf8.count <= 206_000,
      let m = try? JSONDecoder().decode(Request.self, from: Data(text.utf8))
    else { throw Failure.invalid }
    switch m.op {
    case "begin":
      guard shared == nil, current == nil else { throw Failure.busy }
      guard let format = m.format, let limit = limits[format],
        let bytes = m.bytes, (1...limit).contains(bytes), let name = m.title,
        (1...48).contains(name.utf16.count),
        name.unicodeScalars.allSatisfy({
          CharacterSet.alphanumerics.contains($0) || $0 == "-" || $0 == "_"
        })
      else { throw Failure.invalid }
      let folder = FileManager.default.temporaryDirectory.appendingPathComponent(
        UUID().uuidString, isDirectory: true)
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      let file = folder.appendingPathComponent(name + "." + format)
      do {
        try Data().write(to: file, options: .withoutOverwriting)
        current = Transfer(
          url: file, format: format, count: bytes, stream: try FileHandle(forWritingTo: file))
      } catch {
        try? FileManager.default.removeItem(at: folder)
        throw error
      }
    case "cancel": discard()
    case "part":
      guard var active = current, active.written == m.start, let s = m.data, s.utf8.count <= 196608,
        let bytes = Data(base64Encoded: s), !bytes.isEmpty,
        active.written + bytes.count <= active.count
      else { throw Failure.invalid }
      try active.stream.write(contentsOf: bytes)
      active.written += bytes.count
      current = active
    case "finish":
      guard let active = current, active.written == active.count else { throw Failure.interrupted }
      try active.stream.close()
      let file = try FileHandle(forReadingFrom: active.url)
      defer { try? file.close() }
      let head = try file.read(upToCount: 48) ?? Data()
      let valid: Bool
      switch active.format {
      case "png": valid = head.starts(with: [137, 80, 78, 71, 13, 10, 26, 10])
      case "html": valid = head.starts(with: Data("<!doctype html>".utf8))
      case "mp4": valid = head.dropFirst(4).starts(with: Data("ftyp".utf8))
      case "webm": valid = head.starts(with: [0x1a, 0x45, 0xdf, 0xa3])
      case "florafold":
        let prefix = Data("FloraFoldLibrary/1\n".utf8)
        valid = head.count == 48 && head.starts(with: prefix) && head[prefix.count] <= 1
      case "flower.json":
        let obj =
          try JSONSerialization.jsonObject(with: Data(contentsOf: active.url)) as? [String: Any]
        valid = (obj?["format"] as? String) == "FloraFold/1" && obj?["stems"] is [Any]
      default: valid = false
      }
      guard valid else { throw Failure.invalid }
      current = nil
      shared = active.url
      return active.url
    default: throw Failure.invalid
    }
    return nil
  }
}
