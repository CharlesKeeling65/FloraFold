import SwiftUI

@main
struct FloraFold: App {
  var body: some Scene {
    WindowGroup {
      StudioWebView()
        .ignoresSafeArea(.container, edges: [.bottom, .horizontal])
    }
  }
}
