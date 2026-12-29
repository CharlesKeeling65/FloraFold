import Foundation
import WebKit

// A stable origin keeps the same persistent WebKit store across upgrades.
// The handler can only read assets named in our build manifest.
final class StudioResources: NSObject, WKURLSchemeHandler {
  static let scheme = "florafold"
  static let home = URL(string: "florafold://localhost/index.html")!
  private struct Manifest: Decodable { var files: [String: String] }
  private let folder: URL
  private let allowed: Set<String>
  private let types = [
    "html": "text/html", "js": "text/javascript", "jpg": "image/jpeg", "webp": "image/webp",
  ]
  override init() {
    let url = Bundle.main.bundleURL.appendingPathComponent("Studio", isDirectory: true)
    folder = url
    if let data = try? Data(contentsOf: url.appendingPathComponent("files.json")),
      let manifest = try? JSONDecoder().decode(Manifest.self, from: data)
    {
      allowed = Set(manifest.files.keys)
    } else {
      allowed = []
    }
    super.init()
  }
  static func isPage(_ url: URL?) -> Bool {
    guard let url, url.scheme == scheme, url.host == "localhost",
      url.user == nil, url.password == nil, url.port == nil
    else { return false }
    return url.path == "/index.html" || url.path == "/studio.html"
  }
  func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
    guard let url = task.request.url, url.scheme == Self.scheme, url.host == "localhost",
      url.port == nil, url.user == nil, url.password == nil, task.request.httpMethod == "GET",
      let type = types[url.pathExtension], url.path.hasPrefix("/")
    else {
      task.didFailWithError(URLError(.badURL))
      return
    }
    let name = String(url.path.dropFirst())
    guard allowed.contains(name),
      let data = try? Data(
        contentsOf: folder.appendingPathComponent(name), options: [.mappedIfSafe])
    else {
      task.didFailWithError(URLError(.fileDoesNotExist))
      return
    }
    let text = ["js", "html"].contains(url.pathExtension) ? "UTF-8" : nil
    task.didReceive(
      URLResponse(
        url: url, mimeType: type, expectedContentLength: data.count,
        textEncodingName: text))
    task.didReceive(data)
    task.didFinish()
  }
  func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
