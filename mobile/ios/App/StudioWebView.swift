import SwiftUI
import WebKit

struct StudioWebView: UIViewRepresentable {
  func makeCoordinator() -> Coordinator { Coordinator() }
  func makeUIView(context: Context) -> WKWebView {
    let config = WKWebViewConfiguration()
    config.setURLSchemeHandler(StudioResources(), forURLScheme: StudioResources.scheme)
    config.websiteDataStore = .default()
    let handler = context.coordinator
    config.userContentController.addScriptMessageHandler(
      handler, contentWorld: .page, name: "flora")
    let web = WKWebView(frame: .zero, configuration: config)
    handler.web = web
    web.navigationDelegate = handler
    web.uiDelegate = handler
    web.scrollView.contentInsetAdjustmentBehavior = .never
    web.allowsBackForwardNavigationGestures = false
    web.load(URLRequest(url: StudioResources.home))
    return web
  }
  func updateUIView(_ web: WKWebView, context: Context) {}
  static func dismantleUIView(_ web: WKWebView, coordinator: Coordinator) {
    web.configuration.userContentController.removeScriptMessageHandler(
      forName: "flora", contentWorld: .page)
    web.stopLoading()
    Task { await coordinator.channel.stop() }
  }
  @MainActor
  final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate,
    WKScriptMessageHandlerWithReply
  {
    weak var web: WKWebView?
    let channel = FileExport()
    private var presenter: UIViewController? {
      var v = web?.window?.rootViewController
      while let presented = v?.presentedViewController { v = presented }
      return v
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async
      -> WKNavigationActionPolicy
    {
      guard action.targetFrame?.isMainFrame == true, StudioResources.isPage(action.request.url)
      else { return .cancel }
      return .allow
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
      Task { await channel.stop() }
      var url = URLComponents(url: StudioResources.home, resolvingAgainstBaseURL: false)!
      url.fragment = "works"
      webView.load(URLRequest(url: url.url!))
    }
    func webView(
      _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
      withError error: Error
    ) {
      guard (error as NSError).code != NSURLErrorCancelled, let presenter else { return }
      let alert = UIAlertController(
        title: "工作室加载中断", message: "请重新打开。已经保存的作品仍在本机。", preferredStyle: .alert)
      alert.addAction(
        UIAlertAction(title: "重新打开", style: .default) { _ in
          webView.load(URLRequest(url: StudioResources.home))
        })
      presenter.present(alert, animated: true)
    }
    func userContentController(
      _ controller: WKUserContentController, didReceive message: WKScriptMessage,
      replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void
    ) {
      guard let web, message.webView === web, message.frameInfo.isMainFrame,
        message.name == "flora",
        StudioResources.isPage(web.url), let body = message.body as? String,
        body.utf8.count <= 206_000
      else {
        replyHandler(nil, "Unsupported request")
        return
      }
      Task {
        do {
          if let file = try await channel.receive(body) {
            guard let presenter else {
              await channel.complete(file)
              replyHandler(false, nil)
              return
            }
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            if let pop = sheet.popoverPresentationController {
              pop.sourceView = presenter.view
              pop.sourceRect = CGRect(
                x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
              pop.permittedArrowDirections = []
            }
            sheet.completionWithItemsHandler = { [channel] _, _, _, _ in
              Task { await channel.complete(file) }
            }
            presenter.present(sheet, animated: true)
          }
          replyHandler(true, nil)
        } catch {
          await channel.stop()
          replyHandler(false, nil)
        }
      }
    }
    func webView(
      _ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
      initiatedByFrame frame: WKFrameInfo,
      completionHandler: @escaping @MainActor @Sendable (Bool) -> Void
    ) {
      guard frame.isMainFrame, StudioResources.isPage(webView.url), let presenter else {
        completionHandler(false)
        return
      }
      let alert = UIAlertController(title: "FloraFold", message: message, preferredStyle: .alert)
      alert.addAction(UIAlertAction(title: "取消", style: .cancel) { _ in completionHandler(false) })
      alert.addAction(UIAlertAction(title: "继续", style: .default) { _ in completionHandler(true) })
      presenter.present(alert, animated: true)
    }
    func webView(
      _ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
      initiatedByFrame frame: WKFrameInfo,
      completionHandler: @escaping @MainActor @Sendable () -> Void
    ) {
      guard frame.isMainFrame, StudioResources.isPage(webView.url), let presenter else {
        completionHandler()
        return
      }
      let alert = UIAlertController(title: "FloraFold", message: message, preferredStyle: .alert)
      alert.addAction(UIAlertAction(title: "知道了", style: .default) { _ in completionHandler() })
      presenter.present(alert, animated: true)
    }
  }
}
