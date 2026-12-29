#!/bin/bash
# Builds, signs and notarizes the macOS installer for the local AI helper.
# Run by the maintainer on a Mac. See README.md for the setup.
#
#   DEVELOPER_ID_APP        "Developer ID Application: Name (TEAMID)"
#   DEVELOPER_ID_INSTALLER  "Developer ID Installer: Name (TEAMID)"
#   NOTARY_PROFILE          keychain profile from: xcrun notarytool store-credentials
#   NODE_BINARY             standalone node binary from nodejs.org (not Homebrew's)
#   VERSION                 optional, default 1.0.0
#   EXTRA_EXTENSION_ID      optional, also allow one unpacked build
set -euo pipefail

[ "$(uname -s)" = Darwin ] || { echo "Run this on macOS." >&2; exit 1; }
: "${DEVELOPER_ID_APP:?}" "${DEVELOPER_ID_INSTALLER:?}" "${NOTARY_PROFILE:?}" "${NODE_BINARY:?}"
VERSION="${VERSION:-1.0.0}"
HOST=com.reachos.local_ai
DEST="/Library/Application Support/ReachOS/local-ai"

origins='"chrome-extension://ligaanjkjpgaieabfmbeecehhhfoiecf/"'
if [ -n "${EXTRA_EXTENSION_ID:-}" ]; then
  [[ "$EXTRA_EXTENSION_ID" =~ ^[a-p]{32}$ ]] || { echo "EXTRA_EXTENSION_ID is not an extension ID." >&2; exit 1; }
  origins="$origins, \"chrome-extension://$EXTRA_EXTENSION_ID/\""
fi

if otool -L "$NODE_BINARY" | grep -v ':$' | grep -Ev '^[[:space:]]*(/usr/lib/|/System/)'; then
  echo "NODE_BINARY depends on the libraries above. Use the binary from nodejs.org." >&2
  exit 1
fi

here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
root="$work/root"
app="$root$DEST"
mkdir -p "$app" "$here/dist"

install -m 755 "$NODE_BINARY" "$app/node"
install -m 644 "$here/host.mjs" "$app/host.mjs"
echo '{ "discover": true }' > "$app/config.json"
printf '#!/bin/sh\nexec "%s/node" "%s/host.mjs"\n' "$DEST" "$DEST" > "$app/start.sh"
chmod 755 "$app/start.sh"

# System-wide folders, so the installer needs no per-user script.
for dir in "/Library/Google/Chrome" "/Library/Application Support/Chromium" "/Library/Microsoft/Edge"; do
  mkdir -p "$root$dir/NativeMessagingHosts"
  cat > "$root$dir/NativeMessagingHosts/$HOST.json" <<EOF
{
  "name": "$HOST",
  "description": "ReachOS local AI helper",
  "path": "$DEST/start.sh",
  "type": "stdio",
  "allowed_origins": [$origins]
}
EOF
done

# Node needs these to run with the hardened runtime.
cat > "$work/node.entitlements" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>com.apple.security.cs.allow-jit</key><true/>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/>
</dict></plist>
EOF
codesign --force --options runtime --timestamp --entitlements "$work/node.entitlements" --sign "$DEVELOPER_ID_APP" "$app/node"
codesign --verify --strict "$app/node"
"$app/node" --check "$app/host.mjs"

chmod -R go-w "$root"
pkgbuild --root "$root" --identifier "$HOST" --version "$VERSION" --install-location / "$work/component.pkg"
pkg="$here/dist/ReachOS-Helper-$VERSION.pkg"
productbuild --sign "$DEVELOPER_ID_INSTALLER" --timestamp --package "$work/component.pkg" "$pkg"
pkgutil --check-signature "$pkg"

xcrun notarytool submit "$pkg" --keychain-profile "$NOTARY_PROFILE" --wait
# Stapling fails when notarization was rejected.
xcrun stapler staple "$pkg"
spctl --assess --type install --verbose "$pkg"
echo "Built $pkg"
