import Foundation
import Capacitor

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/GitRefsPlugin.java.
/// Reads a plugin repo's git ref advertisement
/// (github.com/owner/repo.git/info/refs?service=git-upload-pack) so the web layer
/// can resolve a branch to a commit SHA without the rate-limited GitHub REST API.
/// Only https://github.com is ever contacted; redirects are followed by hand
/// (up to 3) and only to that host. Every failure resolves { text: null }.
@objc(GitRefsPlugin)
public class GitRefsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GitRefsPlugin"
    public let jsName = "GitRefs"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "fetch", returnType: CAPPluginReturnPromise),
    ]

    private static let userAgent = "git/2.45.0"
    private static let maxBytes = 4 * 1024 * 1024
    private static let maxRedirects = 3
    private static let timeoutSeconds: TimeInterval = 15

    @objc func fetch(_ call: CAPPluginCall) {
        guard let owner = call.getString("owner"),
              let repo = call.getString("repo"),
              GitRefsPlugin.validName(owner),
              GitRefsPlugin.validName(repo),
              let url = URL(string: "https://github.com/\(owner)/\(repo).git/info/refs?service=git-upload-pack")
        else {
            call.resolve(["text": NSNull()])
            return
        }

        let delegate = GithubRedirectDelegate(maxRedirects: GitRefsPlugin.maxRedirects)
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = GitRefsPlugin.timeoutSeconds
        config.timeoutIntervalForResource = GitRefsPlugin.timeoutSeconds
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        do {
            try ZamProxy.apply(to: config)
        } catch {
            call.resolve(["text": NSNull()])
            return
        }
        let session = URLSession(configuration: config, delegate: delegate, delegateQueue: nil)

        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.cachePolicy = .reloadIgnoringLocalCacheData
        request.timeoutInterval = GitRefsPlugin.timeoutSeconds
        request.setValue(GitRefsPlugin.userAgent, forHTTPHeaderField: "User-Agent")
        request.setValue("*/*", forHTTPHeaderField: "Accept")

        let task = session.dataTask(with: request) { data, response, error in
            defer { session.finishTasksAndInvalidate() }
            guard error == nil,
                  let http = response as? HTTPURLResponse,
                  http.statusCode == 200,
                  let data = data,
                  data.count <= GitRefsPlugin.maxBytes,
                  let text = String(data: data, encoding: .utf8)
            else {
                call.resolve(["text": NSNull()])
                return
            }
            call.resolve(["text": text])
        }
        task.resume()
    }

    /// Same rule as electron/gitRefs.cjs and GitRefsPlugin.java: a GitHub owner or repo name, no "..".
    private static func validName(_ name: String) -> Bool {
        guard !name.isEmpty, name.count <= 100, !name.contains("..") else { return false }
        guard let range = name.range(of: "^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$", options: .regularExpression) else {
            return false
        }
        return range.lowerBound == name.startIndex && range.upperBound == name.endIndex
    }
}

private final class GithubRedirectDelegate: NSObject, URLSessionTaskDelegate {
    private let maxRedirects: Int
    private var redirects = 0

    init(maxRedirects: Int) {
        self.maxRedirects = maxRedirects
    }

    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        redirects += 1
        guard redirects <= maxRedirects,
              let url = request.url,
              url.scheme?.lowercased() == "https",
              url.host?.lowercased() == "github.com"
        else {
            completionHandler(nil)
            return
        }
        var next = request
        next.setValue("git/2.45.0", forHTTPHeaderField: "User-Agent")
        next.setValue("*/*", forHTTPHeaderField: "Accept")
        completionHandler(next)
    }
}
