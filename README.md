# Unreeled

Instagram without Reels on your iPhone. Unreeled shows instagram.com in its own app, takes Reels out everywhere and keeps your feed, stories, messages, profiles and search.

It is based on [Unhooked](https://github.com/Unhooked-Team/unhooked) by Panagis Xydis, used under the MIT licence. Unhooked's name and icon belong to its author (see [TRADEMARK.md](TRADEMARK.md)), so this fork has its own. Most of the app is Unhooked's work; this fork adds the changes listed below.

It is not on the App Store. You build it for your own iPhone with your own Apple account, and a free one is enough.

## What this fork adds to Unhooked

| Area | Change |
|---|---|
| Bottom bar | Instagram's own bar with its real icons, floating as a frosted capsule, with the Reels button and its slot removed. Hold Home to open Settings. Unhooked's own bar (Liquid Glass) is still a switch in Settings > Lab. |
| Feed | Reels taken out of the feed, also from accounts you follow. Photo sets with a clip in them stay. |
| Opening | Straight to Instagram, no intro. A plain screen until the first post is drawn, no loading line. |
| Login | The app names itself Safari to Instagram, which ends a captcha loop on login. |
| Renewing | A free Apple account signs apps for 7 days. `scripts/renew-phone.sh` renews the app from your Mac, every evening if you like, and the app warns you in its last 2 days. |
| Your settings | Your app name, IDs and iPhone live in `.env`, which is never committed. |

Everything else is Unhooked's: switches for suggested posts, ads, stories and counts, Reels sent in messages, messages only, a daily limit, swipe to reply, pull to reload, smooth swipe back and calls in the Lab.

## Set up

1. A Mac with Xcode 26 or later. In Xcode > Settings > Accounts, add your Apple ID (a free one works). Select it, then Manage Certificates > + > Apple Development.
2. Copy `.env.example` to `.env` and fill it in. Keep comments out of `.env`, because Xcode reads it too.

   | Key | What it is | Where to find it |
   |---|---|---|
   | `APP_NAME` | The name under the icon | Your choice |
   | `BUNDLE_ID` | A unique ID for your copy of the app | Your choice, for example `com.yourname.unreeled` |
   | `DEVELOPMENT_TEAM` | Your Apple team ID, 10 letters and digits | Run `security find-identity -v -p codesigning` to see your "Apple Development: …" name, then `security find-certificate -c "Apple Development: Your Name" -p \| openssl x509 -noout -subject`. The team ID is the `OU=` value. |
   | `PHONE_ID` | Your iPhone | Connect it and run `xcrun devicectl list devices`. It is the Identifier column. |

3. On the iPhone, turn on Settings > Privacy & Security > Developer Mode and restart. Connect it to the Mac and unlock it.
4. Run `scripts/renew-phone.sh --now`. It builds the app and installs it. The first time, trust your Apple ID on the iPhone under Settings > General > VPN & Device Management.
5. Optional: run `scripts/renew-phone.sh --install` and the Mac checks every evening at 20:00, renewing when 3 days or less are left. You get a Mac notification either way, and the log is `~/Library/Logs/insta-control-renew.log`.

To use another icon, replace `Unhooked/Assets.xcassets/AppIcon.appiconset/icon-1024.png` with a 1024 x 1024 PNG without transparency. If it should stay on your Mac only, run `git update-index --skip-worktree` on that path.

## How it works

- The app is a web view that loads instagram.com. There is no server and no account, and nothing is collected.
- Every switch is a block in `Unhooked/rules.json`.
- `Unhooked/GuardScript.swift` runs in every page before it draws. It hides what is switched off, refuses the Reels addresses and takes unwanted posts out of the feed's data before Instagram draws them.
- `Unhooked/WebCoordinator.swift` checks every full page load against the same rules.

The code keeps Unhooked's folder and file names, so fixes from Unhooked can still be merged.

## Tests

| Command | What it checks |
|---|---|
| `node tests/guard-test.js` | The page script in a stand-in page: Reels out of the feed, the floating bar, holding Home, the start screen |
| `node --test tests/look-test.js` | The `.env` wiring, own name and icon, bar order, defaults, login pages, the expiry warning and the renew script's settings |
| `sh tests/ui/run.sh` | Real taps and swipes in the simulator "iPhone 17" (from Unhooked) |

## Bugs and ideas

Open an issue: https://github.com/SuWh1/insta-control/issues

## Licence

MIT, see [LICENSE](LICENSE). The licence keeps Unhooked's copyright notice. Unhooked's name and icon are not part of it ([TRADEMARK.md](TRADEMARK.md)).

Not affiliated with, endorsed by or sponsored by Instagram, Meta or Unhooked's author. Instagram is a trademark of Meta.
