#!/bin/zsh
# Renews the app on your iPhone: a free Apple account signs it for 7 days only. Values come from .env.
#   scripts/renew-phone.sh            renew when 3 days or less are left
#   scripts/renew-phone.sh --now      renew at once
#   scripts/renew-phone.sh --install  check every evening at 20:00 (a LaunchAgent)
#   scripts/renew-phone.sh --check    show what was read from .env
set -u
PROJECT="${0:A:h:h}"
ENV_FILE="${ENV_FILE:-$PROJECT/.env}"
BUILD="$HOME/Library/Caches/insta-control-build"
APP="$BUILD/Build/Products/Release-iphoneos/Unhooked.app"
OLD="$HOME/Library/Application Support/insta-control/old-profiles"
LOG="$HOME/Library/Logs/insta-control-renew.log"

setting() { [[ -f "$ENV_FILE" ]] && sed -n "s/^$1=//p" "$ENV_FILE" | tail -1 }
TEAM=$(setting DEVELOPMENT_TEAM)
BUNDLE_ID=$(setting BUNDLE_ID)
PHONE=$(setting PHONE_ID)
if [[ ! "$TEAM" =~ '^[A-Z0-9]{10}$' || ! "$BUNDLE_ID" =~ '^[A-Za-z0-9.-]+$' || ! "$PHONE" =~ '^[A-Za-z0-9-]+$' ]]; then
  echo "Set DEVELOPMENT_TEAM, BUNDLE_ID and PHONE_ID in $ENV_FILE (see .env.example)." >&2
  exit 1
fi
APP_ID="$TEAM.$BUNDLE_ID"
LABEL="$BUNDLE_ID.renew"

say() {
  echo "$(date '+%F %T') $1" >> "$LOG"
  osascript -e 'on run args' -e 'display notification (item 1 of args) with title "Renew app"' -e 'end run' -- "$1" >/dev/null 2>&1
}

case "${1:-}" in
  --check)
    echo "APP_ID=$APP_ID PHONE=$PHONE"
    exit 0 ;;
  --install)
    AGENT="$HOME/Library/LaunchAgents/$LABEL.plist"
    mkdir -p "${AGENT:h}"
    cat > "$AGENT" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key><string>$LABEL</string>
	<key>ProgramArguments</key><array><string>/bin/zsh</string><string>${0:A}</string></array>
	<key>StartCalendarInterval</key><dict><key>Hour</key><integer>20</integer><key>Minute</key><integer>0</integer></dict>
	<key>StandardOutPath</key><string>$LOG</string>
	<key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
EOF
    launchctl bootout "gui/$(id -u)" "$AGENT" 2>/dev/null
    launchctl bootstrap "gui/$(id -u)" "$AGENT" && echo "Checks every evening at 20:00. Log: $LOG"
    exit ;;
esac

if [[ "${1:-}" != "--now" && -f "$APP/embedded.mobileprovision" ]]; then
  expires=$(security cms -D -i "$APP/embedded.mobileprovision" 2>/dev/null | plutil -extract ExpirationDate raw -)
  left=$(( $(date -j -u -f '%Y-%m-%dT%H:%M:%SZ' "$expires" +%s) - $(date +%s) ))
  (( left > 3 * 86400 )) && exit 0
fi

if ! xcrun devicectl list devices 2>/dev/null | grep -F "$PHONE" | grep -q " available"; then
  say "Not renewed: iPhone not found. Connect it to the Mac, it tries again tomorrow evening."
  exit 1
fi

# Xcode keeps using a profile until it runs out, so this app's old one is moved aside to get a fresh 7 days.
mkdir -p "$OLD"
for dir in "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles" "$HOME/Library/MobileDevice/Provisioning Profiles"; do
  for profile in "$dir"/*.mobileprovision(N); do
    security cms -D -i "$profile" 2>/dev/null | grep -qF ">$APP_ID<" && mv "$profile" "$OLD/"
  done
done

if ! xcodebuild -project "$PROJECT/Unhooked.xcodeproj" -scheme Unhooked -configuration Release -destination "id=$PHONE" \
     -derivedDataPath "$BUILD" -allowProvisioningUpdates build >> "$LOG" 2>&1; then
  say "Not renewed: the build failed. Details in ~/Library/Logs/insta-control-renew.log"
  exit 1
fi
if ! xcrun devicectl device install app --device "$PHONE" "$APP" >> "$LOG" 2>&1; then
  # The build already holds the fresh profile; without it, the next check reads the phone as renewed.
  rm -rf "$APP"
  say "Not renewed: could not install on the iPhone. Unlock it and keep it connected, it tries again tomorrow evening."
  exit 1
fi
say "Renewed: the app works for 7 more days."
