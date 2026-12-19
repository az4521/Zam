import Foundation

/// Public half (ECDSA P-256, base64 SPKI DER) of the key that signs web bundles
/// (scripts/build-bundle.mjs). Same key as electron/bundleKey.cjs and
/// android/.../WebBundleKey.java; checked by src/lib/utils/bundleKeyParity.test.ts.
enum WebBundleKey {
    static let publicKey =
        "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEU30IJ5LRu3L85Dg64AKcn0RCOSzgYHw0bjpEDAXh9TPqmir2RB4q/4L9RvtLf84mG0Ib+VmOrR/u/8QWt7Dk5Q=="
}
