import Foundation

/// When this copy of the app stops opening. A free Apple account signs it for 7 days only.
enum Expiry {
    static let warnBefore: TimeInterval = 2 * 24 * 3600

    static var date: Date? {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let data = try? Data(contentsOf: url) else { return nil }
        return date(inProfile: data)
    }

    /// The profile is a signed plist: its readable part runs from the XML header to the closing tag.
    static func date(inProfile data: Data) -> Date? {
        guard let start = data.range(of: Data("<?xml".utf8)),
              let end = data.range(of: Data("</plist>".utf8), in: start.lowerBound..<data.endIndex),
              let plist = try? PropertyListSerialization.propertyList(from: data[start.lowerBound..<end.upperBound], format: nil)
                as? [String: Any] else { return nil }
        return plist["ExpirationDate"] as? Date
    }

    static func isSoon(_ expiry: Date?, now: Date = Date()) -> Bool {
        guard let expiry else { return false }
        return expiry.timeIntervalSince(now) <= warnBefore
    }
}
