import UIKit
import WebKit
import Capacitor

/// The app's web view controller.
///
/// The bundled site is a set of instrument pages, each in its own folder
/// (/compass/index.html, /map/index.html ...), linked as "/compass/".
/// Capacitor's default router treats every extension-less path as a
/// single-page-app route and serves the root index.html, which would open the
/// home page for every instrument. NorrieRouter serves the folder's own
/// index.html instead, so every link in the app opens the right instrument,
/// offline, exactly as it does on drnorrie.org.
class NorrieViewController: CAPBridgeViewController {

    override func router() -> Router {
        return NorrieRouter()
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        // Edge swipe goes back to the previous instrument, like any iOS app.
        webView?.allowsBackForwardNavigationGestures = true
    }
}

struct NorrieRouter: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        let pathUrl = URL(fileURLWithPath: path)
        if !pathUrl.pathExtension.isEmpty {
            return basePath + path
        }
        var folder = path
        if !folder.hasSuffix("/") {
            folder += "/"
        }
        let candidate = basePath + folder + "index.html"
        if FileManager.default.fileExists(atPath: candidate) {
            return candidate
        }
        return basePath + "/index.html"
    }
}
