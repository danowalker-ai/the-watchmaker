import SwiftUI
import WebKit

/// Where the game lives. The app loads the newest version from here on every launch,
/// and falls back to the copy bundled inside the app when offline.
let GAME_URL = URL(string: "https://danowalker-ai.github.io/the-watchmaker/")!

struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "haptics")

        let web = WKWebView(frame: .zero, configuration: config)
        let slate = UIColor(red: 15 / 255, green: 30 / 255, blue: 38 / 255, alpha: 1)
        web.isOpaque = false
        web.backgroundColor = slate
        web.scrollView.backgroundColor = slate
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.navigationDelegate = context.coordinator
        #if DEBUG
        web.isInspectable = true
        #endif

        context.coordinator.web = web
        context.coordinator.loadRemote()
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        weak var web: WKWebView?
        let haptics = Haptics()
        private var usingBundle = false
        private var fallbackTask: Task<Void, Never>?

        /// Clear only the web cache (never saved games), then load the newest build.
        func loadRemote() {
            Task { @MainActor [weak self] in
                let types: Set<String> = [WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache]
                await WKWebsiteDataStore.default().removeData(ofTypes: types, modifiedSince: .distantPast)
                guard let self, let web = self.web else { return }
                let request = URLRequest(url: GAME_URL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 6)
                web.load(request)
                self.fallbackTask = Task { @MainActor [weak self] in
                    try? await Task.sleep(for: .seconds(8))
                    if !Task.isCancelled { self?.loadBundle() }
                }
            }
        }

        func loadBundle() {
            fallbackTask?.cancel()
            guard !usingBundle, let web,
                  let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Bundle")
            else { return }
            usingBundle = true
            web.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            fallbackTask?.cancel()
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            loadBundle()
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            loadBundle()
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            haptics.stopAll()
            webView.reload()
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any], let op = body["op"] as? String else { return }
            haptics.handle(op: op, body: body)
        }
    }
}
