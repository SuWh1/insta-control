# insta-control

Unreeled: Instagram without Reels for iPhone, a fork of Unhooked (git remote `upstream`). The app shows instagram.com in a web view, and `Unhooked/GuardScript.swift` takes Reels out. It is not on the App Store: each person builds it with their own Apple account.

## Rules
- Personal values live only in `.env`: the app name, bundle ID, team and iPhone ID. `Config/App.xcconfig` includes it, and `scripts/renew-phone.sh` reads it. Never write these values into the project, scripts, docs or tests.
- Sign only with the team in `.env`. Never touch other teams' provisioning profiles on the Mac.
- The public app is called Unreeled and has its own icon. Never use Unhooked's name or icon (TRADEMARK.md), or Instagram's, in the repo. A personal icon stays local: run `git update-index --skip-worktree` on `icon-1024.png`.
- Keep the diff to upstream small, so upstream fixes still merge when Instagram changes its site.
- Commit only when the owner asks. Ask before booting a simulator or running `tests/ui/run.sh`.

## Tests (no simulator)
- `node tests/guard-test.js`: the page script in a stand-in page.
- `node --test tests/look-test.js`: .env wiring, bar order, defaults, login pages, the expiry warning and the renew script's settings. It compiles RuleStore, UsageTracker and Expiry with swiftc and reads Xcode's build settings.

## Choices made (Dec 2026)
- Instagram's own bottom bar with its real icons, floating as a frosted capsule ("Liquid Glass bottom bar" switch), with the Reels slot removed. Hold Home to open Settings. Unhooked's own bar is a switch, off by default.
- Opens on a plain screen until the first post is drawn, with no loading line.
- The messages list has no bar and keeps its back arrow. That is Instagram's website, not a bug.

## Renewing (a free Apple account signs for 7 days)
- `scripts/renew-phone.sh --now` renews right away: it moves only this app's old profile aside, builds Release and installs it. The login stays. The phone must be connected and unlocked.
- `scripts/renew-phone.sh --install` adds a LaunchAgent that checks every evening at 20:00 and renews when 3 days or less are left. It shows a Mac notification with the result and logs to `~/Library/Logs/insta-control-renew.log`.
- The app warns in its last 2 days (`Unhooked/Expiry.swift`). When the owner says "renew the app", run `--now` and report the result.

## Working with the phone
- Install: `xcrun devicectl device install app --device <PHONE_ID> <path to .app>`. When launching, give app arguments after `--`.
- Debug builds log page addresses. Put the Release build back afterwards.
- To read Instagram's page on the phone: add a temporary script that sends `{type: 'debug'}` messages, run a Debug build with `devicectl device process launch --console`, then remove the script. Record structure only, never posts, names or messages. In the simulator, use `tests/probes/`.
