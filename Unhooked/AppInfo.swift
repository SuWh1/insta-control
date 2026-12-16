import Foundation

/// The few facts about who makes Unreeled and where to reach them.
/// A row in Settings > About appears only for the ones that are filled in, so nothing half-finished shows.
enum AppInfo {
    /// Shown under the app's name and version in Settings > About.
    static let madeBy = "Based on Unhooked by Panagis Xydis"
    /// Opens a new email for suggestions and bug reports.
    static let feedbackEmail = ""
    /// A public website. Empty hides "Tell a friend".
    static let website = ""
    /// The privacy policy and the support page. The App Store asks for both.
    static let privacyPolicy = ""
    static let support = ""
    /// The source code on GitHub. Empty hides the "code is open" and "Star it on GitHub" links.
    static let sourceCode = "https://github.com/SuWh1/insta-control"
    /// Where to report a bug or suggest something.
    static let issues = "https://github.com/SuWh1/insta-control/issues"

    /// Where to support Unhooked on the web (a donation page). Empty: the button says "Coming soon".
    static let supportURL = ""

    /// The number in the app's App Store address, once it has one. Turns on "Rate Unreeled". Example: "6757661674".
    static let appStoreID = ""

    static var version: String {
        let info = Bundle.main.infoDictionary
        let short = info?["CFBundleShortVersionString"] as? String ?? ""
        let build = info?["CFBundleVersion"] as? String ?? ""
        return build.isEmpty ? short : "\(short) (\(build))"
    }

    /// What changed, newest first. Shown in Settings > About.
    static let changes: [(version: String, lines: [String])] = [
        ("1.0", [
            "Instagram without Reels: no Reels tab, no Reels feed, no Reels on profiles.",
            "Switches for suggested posts, ads, feed videos, stories, like counts, Explore and more.",
            "Reels sent in messages: play only the one sent, or none.",
            "Unreeled's own bottom bar, pull down to reload, smooth swipe back.",
            "A tap in the hand when you like, save or send.",
            "Focus: messages only, a daily limit and a break reminder.",
            "Comments can be hidden. A red dot on Messages when something is new.",
            "Calls are in the Lab as a beta.",
            "Today's time and the posts you've seen, in a line at the top.",
            "Help for signing in, and a page on what Unreeled can and can't see.",
        ]),
    ]
}
