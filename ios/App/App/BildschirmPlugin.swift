import UIKit
import Capacitor

/// Bildschirm anlassen, solange das Kundentablet laeuft (lib/kioskGeraet.js).
/// iOS beachtet das nur, solange die App vorne ist.
@objc(BildschirmPlugin)
public class BildschirmPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BildschirmPlugin"
    public let jsName = "Bildschirm"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "wachHalten", returnType: CAPPluginReturnPromise)
    ]

    @objc func wachHalten(_ call: CAPPluginCall) {
        let an = call.getBool("an", false)
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = an
            call.resolve()
        }
    }
}

/// Plugins aus der App selbst kennt Capacitor nicht von allein.
class AppViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(BildschirmPlugin())
    }
}
