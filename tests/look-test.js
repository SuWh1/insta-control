// The app has to look like Instagram itself, with Reels gone. Run: node --test tests/look-test.js
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const project = read('Unhooked.xcodeproj/project.pbxproj');
const settings = key => [...project.matchAll(new RegExp('\\b' + key + ' = "?([^";]+)"?;', 'g'))].map(m => m[1]);

// RuleStore only needs Foundation, so the app's real defaults can be read on the Mac, without a simulator.
let dir, probe;
before(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-test-'));
  fs.writeFileSync(path.join(dir, 'main.swift'), `
import Foundation
let store = RuleStore.shared
let sample = Data([0x30, 0x82]) + Data("<?xml version='1.0' encoding='UTF-8'?><plist version='1.0'><dict><key>ExpirationDate</key><date>2026-12-21T20:36:45Z</date></dict></plist>".utf8) + Data([0xA0, 0x00])
let expiry = Expiry.date(inProfile: sample)
let out: [String: Any] = [
    "expiry": expiry.map { ISO8601DateFormatter().string(from: $0) } ?? "none",
    "noProfile": Expiry.date(inProfile: Data("nothing here".utf8)) == nil,
    "soon": [1.0, 2.5, 3.0].map { (days: Double) in Expiry.isSoon(expiry, now: expiry!.addingTimeInterval(-days * 86400)) },
    "soonWithout": Expiry.isSoon(nil),
    "glassBar": store.active.glassBar, "floatBar": store.active.floatBar, "glassSwitch": store.glassBar, "ownBar": store.active.ownBar,
    "usageBar": store.showUsageBar, "drop": store.active.dropFeedItems, "dmReels": store.active.dmReels,
    "blocked": ["/reels/", "/reels/Cabc/", "/someone/reels/", "/direct/inbox/", "/someone/", "/p/Cabc/"].filter { store.isBlocked(path: $0) },
    "signingIn": ["/accounts/login/", "/auth_platform/recaptcha/?apc=x", "/auth_platform/codeentry/", "/challenge/", "/", "/authors/"].filter { store.isLoginPage(URL(string: "https://www.instagram.com" + $0)) },
    "elsewhere": store.isLoginPage(URL(string: "https://example.com/challenge/")) || store.isLoginPage(nil),
]
print(String(data: try! JSONSerialization.data(withJSONObject: out), encoding: .utf8)!)
`);
  fs.copyFileSync(path.join(root, 'Unhooked/rules.json'), path.join(dir, 'rules.json'));
  probe = path.join(dir, 'look-probe');
  execFileSync('xcrun', ['swiftc', '-swift-version', '5', '-o', probe, path.join(dir, 'main.swift'),
    path.join(root, 'Unhooked/RuleStore.swift'), path.join(root, 'Unhooked/UsageTracker.swift'), path.join(root, 'Unhooked/Expiry.swift')], { stdio: 'pipe' });
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));
// "-key value" arguments stand in for a switch the user has changed in Settings.
const defaults = (...args) => JSON.parse(execFileSync(probe, args, { encoding: 'utf8' }));

test('should keep the name, team and app ID out of the project, in a .env that is never committed', () => {
  assert.deepStrictEqual([settings('DEVELOPMENT_TEAM'), settings('PRODUCT_BUNDLE_IDENTIFIER'), settings('INFOPLIST_KEY_CFBundleDisplayName')], [[], [], []]);
  assert.strictEqual((project.match(/baseConfigurationReference = \w+ \/\* App\.xcconfig \*\//g) || []).length, 2);
  const config = read('Config/App.xcconfig');
  assert.match(config, /#include\? "\.\.\/\.env"/);
  assert.match(config, /PRODUCT_BUNDLE_IDENTIFIER = \$\(BUNDLE_ID\)/);
  assert.match(config, /INFOPLIST_KEY_CFBundleDisplayName = \$\(APP_NAME\)/);
  assert.match(read('.gitignore'), /^\.env$/m);
  assert.deepStrictEqual(read('.env.example').trim().split('\n').map(l => l.split('=')[0]), ['APP_NAME', 'BUNDLE_ID', 'DEVELOPMENT_TEAM', 'PHONE_ID']);
  assert.strictEqual(execFileSync('git', ['ls-files', '.env'], { cwd: root, encoding: 'utf8' }), '');
});

test('should build with the values in .env, or plain defaults without one', () => {
  const shown = execFileSync('xcodebuild', ['-showBuildSettings', '-project', path.join(root, 'Unhooked.xcodeproj'), '-target', 'Unhooked', '-configuration', 'Release'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const built = key => (shown.match(new RegExp('^\\s*' + key + ' = (.*)$', 'm')) || [])[1] || '';
  const env = fs.existsSync(path.join(root, '.env')) ? read('.env') : '';
  const wanted = (key, fallback) => (env.match(new RegExp('^' + key + '=(.*)$', 'm')) || [])[1] || fallback;
  assert.deepStrictEqual([built('PRODUCT_BUNDLE_IDENTIFIER'), built('DEVELOPMENT_TEAM'), built('INFOPLIST_KEY_CFBundleDisplayName')],
    [wanted('BUNDLE_ID', 'com.example.unreeled'), wanted('DEVELOPMENT_TEAM', ''), wanted('APP_NAME', 'Unreeled')]);
});

test('should read the renew settings from .env and refuse missing or odd ones', () => {
  const script = path.join(root, 'scripts/renew-phone.sh');
  const envFile = path.join(dir, 'test.env');
  const check = text => { fs.writeFileSync(envFile, text); try { return execFileSync('/bin/zsh', [script, '--check'], { env: { ...process.env, ENV_FILE: envFile }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return 'refused ' + e.status; } };
  assert.strictEqual(check('APP_NAME=My App\nBUNDLE_ID=com.example.app\nDEVELOPMENT_TEAM=ABCDE12345\nPHONE_ID=00008150-0001\n'), 'APP_ID=ABCDE12345.com.example.app PHONE=00008150-0001');
  assert.strictEqual(check('BUNDLE_ID=com.example.app\nPHONE_ID=00008150-0001\n'), 'refused 1');
  assert.strictEqual(check('BUNDLE_ID=com.example.app\nDEVELOPMENT_TEAM=$(rm -rf ~)\nPHONE_ID=x\n'), 'refused 1');
});

test("should use its own name, icon and contacts, as Unhooked's terms ask, and credit Unhooked", () => {
  const swift = fs.readdirSync(path.join(root, 'Unhooked')).filter(f => f.endsWith('.swift'));
  const said = [];
  for (const f of swift) {
    for (const m of read('Unhooked/' + f).matchAll(/"([^"\n]*Unhooked[^"\n]*)"/g)) {
      if (!/^\[Unhooked\]|_UnhookedNoStrip|[Bb]ased on Unhooked/.test(m[1])) said.push(f + ': ' + m[1]);
    }
  }
  assert.deepStrictEqual(said, []);
  assert.ok(!swift.some(f => read('Unhooked/' + f).includes('unhookedteam@')));
  assert.match(read('Unhooked/AppInfo.swift'), /madeBy = "Based on Unhooked by Panagis Xydis"/);
  assert.match(read('Config/App.xcconfig'), /^APP_NAME = Unreeled$/m);
  assert.match(read('.env.example'), /^APP_NAME=Unreeled$/m);
  // 86db4bf is the Unhooked version this fork started from.
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const about = 'Unhooked/Assets.xcassets/AboutIcon.imageset/about-icon.png';
  const icon = 'Unhooked/Assets.xcassets/AppIcon.appiconset/icon-1024.png';
  assert.notStrictEqual(git('hash-object', about), git('rev-parse', '86db4bf:' + about));
  assert.notStrictEqual(git('rev-parse', ':' + icon), git('rev-parse', '86db4bf:' + icon));
});

test('should carry one opaque 1024 icon and none of the old hook icons', () => {
  const set = 'Unhooked/Assets.xcassets/AppIcon.appiconset';
  assert.deepStrictEqual(JSON.parse(read(set + '/Contents.json')).images.map(i => i.filename), ['icon-1024.png']);
  assert.deepStrictEqual(fs.readdirSync(path.join(root, set)).sort(), ['Contents.json', 'icon-1024.png']);
  const png = fs.readFileSync(path.join(root, set, 'icon-1024.png'));
  assert.deepStrictEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1024, 1024]);
  assert.strictEqual(png[25], 2, 'RGB without alpha: Xcode refuses a see-through icon');
});

test("should have Instagram's buttons in Instagram's order, without Reels and without a gear", () => {
  const bar = read('Unhooked/BottomBar.swift');
  assert.ok(!bar.includes('gearshape'));
  const [plain, glass] = bar.split('struct GlassBottomBar');
  const order = (code, call) => [...code.matchAll(new RegExp('^ +' + call + '\\(\\.(\\w+), "', 'gm'))].map(m => m[1]);
  assert.deepStrictEqual(order(plain, 'tab'), ['home', 'messages', 'search']);
  assert.deepStrictEqual(order(glass, 'item'), ['home', 'messages', 'search']);
});

test('should still reach Settings by holding the first button, also in messages only', () => {
  const bar = read('Unhooked/BottomBar.swift');
  assert.strictEqual((bar.match(/settings: tab == \(messagesOnly \? \.messages : \.home\) \? openSettings : nil/g) || []).length, 2);
});

test('should open straight on Instagram, without an intro or a strip on the login page', () => {
  assert.ok(!read('Unhooked/WebModel.swift').includes('hasSeenIntro"'));
  assert.ok(!read('Unhooked/ContentView.swift').includes('LoginHelpBar'));
});

test('should never point to a gear that is not there', () => {
  for (const f of fs.readdirSync(path.join(root, 'Unhooked')).filter(f => f.endsWith('.swift'))) {
    const said = read('Unhooked/' + f).split('\n').filter(l => !l.trim().startsWith('//') && /"[^"]*\bthe gear\b[^"]*"/i.test(l));
    assert.deepStrictEqual(said, [], f);
  }
});

test('should name itself Safari to Instagram, as other iPhone browsers do', () => {
  assert.match(read('Unhooked/InstagramWebView.swift'), /configuration\.applicationNameForUserAgent = "Version\/\\\(\w+\)\.0 Mobile\/15E148 Safari\/604\.1"/);
});

test('should put the release build on the phone, which keeps no browsing log', () => {
  const launch = read('Unhooked.xcodeproj/xcshareddata/xcschemes/Unhooked.xcscheme').split('<LaunchAction')[1];
  assert.match(launch.split('>')[0], /buildConfiguration = "Release"/);
});

test('should open on a calm screen without a loading line, the page fading in once it is drawn', () => {
  const view = read('Unhooked/ContentView.swift');
  assert.ok(!view.includes('ProgressView(value: model.progress)'));
  assert.match(view, /if !model\.pageReady/);
  assert.match(view, /model\.pageReady = true/, 'it never stays up for good');
  assert.match(read('Unhooked/WebCoordinator.swift'), /case "ready":\s*\n\s*model\.pageReady = true/);
});

test("should start with Instagram's own bar floating as glass, and without the time line", () => {
  const d = defaults();
  assert.deepStrictEqual([d.ownBar, d.floatBar, d.glassBar, d.glassSwitch, d.usageBar], [false, true, false, true, false]);
});

test("should still give the app's own glass bar when it is switched on", () => {
  const d = defaults('-extra.ownBar', 'YES');
  assert.deepStrictEqual([d.ownBar, d.glassBar, d.floatBar], [true, true, false]);
});

test('should let the glass switch work with either bar', () => {
  assert.ok(!read('Unhooked/MoreSettings.swift').includes('.disabled(!store.ownBar)'));
  assert.strictEqual(defaults('-extra.glassBar', 'NO').floatBar, false);
});

test('should keep Reels, suggestions and ads out of the feed from the first launch', () => {
  assert.deepStrictEqual(defaults().drop.sort(), ['ad', 'reel', 'suggested']);
});

test('should refuse every Reels address and nothing else', () => {
  assert.deepStrictEqual(defaults().blocked, ['/reels/', '/reels/Cabc/', '/someone/reels/']);
});

test('should treat the captcha and code pages as part of logging in', () => {
  const d = defaults();
  assert.deepStrictEqual(d.signingIn, ['/accounts/login/', '/auth_platform/recaptcha/?apc=x', '/auth_platform/codeentry/', '/challenge/']);
  assert.strictEqual(d.elsewhere, false);
});

test('should play only the one Reel a friend sent', () => {
  assert.strictEqual(defaults().dmReels, 'one');
});

test('should respect switches the user has changed', () => {
  const d = defaults('-extra.glassBar', 'NO', '-extra.usageBar', 'YES', '-block.feedReels', 'NO');
  assert.deepStrictEqual([d.glassBar, d.glassSwitch, d.usageBar, d.drop.includes('reel')], [false, false, true, false]);
});

test("should read when the free Apple signing runs out from the app's own profile", () => {
  const d = defaults();
  assert.deepStrictEqual([d.expiry, d.noProfile], ['2026-12-21T20:36:45Z', true]);
});

test('should warn only in the last two days before the app stops opening', () => {
  const d = defaults();
  assert.deepStrictEqual([...d.soon, d.soonWithout], [true, false, false, false]);
});

test('should show the warning as a box in the app, at most once a day', () => {
  assert.match(read('Unhooked/ContentView.swift'), /\.alert\([^)]*model\.expiryWarning/);
  assert.match(read('Unhooked/WebModel.swift'), /expiryWarnedOn/);
});

test('should renew on the Mac a day before the app starts warning, touching only its own profile', () => {
  const script = read('scripts/renew-phone.sh');
  assert.match(script, /left > 3 \* 86400/);
  assert.match(read('Unhooked/Expiry.swift'), /warnBefore: TimeInterval = 2 \* 24 \* 3600/);
  assert.match(script, /APP_ID="\$TEAM\.\$BUNDLE_ID"/);
  assert.match(script, /grep -qF ">\$APP_ID<"/);
});

test('should keep Reels blocked even if the saved switch says otherwise', () => {
  assert.ok(defaults('-block.reels', 'NO').blocked.includes('/reels/'));
});
