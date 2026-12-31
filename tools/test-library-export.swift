import Foundation

@main struct VerifyLibraryExport {
  static func main() async throws {
    let channel = FileExport()
    func send(_ object: [String: Any]) async throws -> URL? {
      try await channel.receive(
        String(decoding: JSONSerialization.data(withJSONObject: object), as: UTF8.self))
    }
    func start(_ length: Int, _ title: String = "FloraFold_20261230_abcd") async throws {
      _ = try await send(["op": "begin", "format": "florafold", "title": title, "bytes": length])
    }
    func write(_ bytes: Data) async throws {
      for start in stride(from: 0, to: bytes.count, by: 144 * 1024) {
        let end = min(start + 144 * 1024, bytes.count)
        _ = try await send([
          "op": "part", "start": start, "data": bytes[start..<end].base64EncodedString(),
        ])
      }
    }
    for path in CommandLine.arguments.dropFirst() {
      let input = try Data(contentsOf: URL(fileURLWithPath: path))
      try await start(input.count)
      try await write(input)
      guard let url = try await send(["op": "finish"]) else { fatalError() }
      let stored = try Data(contentsOf: url)
      precondition(stored == input && url.pathExtension == "florafold")
      await channel.complete(url)
      precondition(!FileManager.default.fileExists(atPath: url.path))
      print("PASS Swift round trip and clean-up", input.count)
    }
    do {
      try await start(134_217_729)
      fatalError("size")
    } catch {}
    do {
      try await start(2048, "../other")
      fatalError("title")
    } catch {}
    try await start(200)
    do {
      _ = try await send(["op": "finish"])
      fatalError("partial")
    } catch {}
    await channel.stop()
    try await start(512)
    try await write(Data(repeating: 3, count: 512))
    do {
      _ = try await send(["op": "finish"])
      fatalError("header")
    } catch {}
    await channel.stop()
    try await start(100)
    _ = try await send(["op": "cancel"])
    print("PASS size, title, interrupted transfer, wrong type and cancellation")
  }
}
