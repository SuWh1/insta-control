import SwiftUI

/// Settings > Support Unreeled: what this fork is, and free ways to help.
struct SupportView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Image(systemName: "heart.fill")
                    .font(.system(size: 30))
                    .foregroundStyle(.pink)
                    .frame(width: 64, height: 64)
                    .background(Color.pink.opacity(0.15), in: Circle())
                    .frame(maxWidth: .infinity)
                Text("Free for everyone, always")
                    .font(.title2.weight(.bold))
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
                Text("Unreeled is a free, open-source app based on Unhooked by Panagis Xydis. All of its code is public, so anyone can check exactly what it does.")
                    .foregroundStyle(.secondary)
                Text("It is not on the App Store. Everyone builds it for their own iPhone with their own Apple account, so there is nothing to pay.")
                    .foregroundStyle(.secondary)

                freeWays

                Text("Thank you for using Unreeled.")
                    .font(.subheadline.weight(.semibold))
                    .frame(maxWidth: .infinity)
                    .padding(.top, 6)
            }
            .padding(24)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Support Unreeled")
        .navigationBarTitleDisplayMode(.inline)
    }

    private var freeWays: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Free ways to help")
                .font(.headline)
            if let url = URL(string: AppInfo.website), !AppInfo.website.isEmpty {
                ShareLink(item: url) { Label("Tell a friend about Unreeled", systemImage: "square.and.arrow.up") }
            }
            if let code = URL(string: AppInfo.sourceCode), !AppInfo.sourceCode.isEmpty {
                Link(destination: code) { Label("Star it on GitHub", systemImage: "star") }
            }
            if !AppInfo.appStoreID.isEmpty,
               let url = URL(string: "https://apps.apple.com/app/id\(AppInfo.appStoreID)?action=write-review") {
                Link(destination: url) { Label("Rate it on the App Store", systemImage: "hand.thumbsup") }
            }
            if let issues = URL(string: AppInfo.issues), !AppInfo.issues.isEmpty {
                Link(destination: issues) { Label("Send an idea or a bug", systemImage: "envelope") }
            }
        }
        .font(.subheadline)
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
}
