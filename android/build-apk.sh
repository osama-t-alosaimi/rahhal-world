#!/bin/bash
# Build «رحّال العالم | Rahhal World» Android APK from the web app in the
# parent folder. No Gradle: aapt2 + javac + d8 + zipalign + apksigner
# from the local SDK (~/workspace/android-sdk).
#
# The APK bundles the current web version (works fully offline) and then
# updates itself over the air from the jsDelivr mirror of
# github.com/osama-t-alosaimi/rahhal-world (OtaUpdater.java +
# tools/make-update-manifest.py): install once, content/UI updates
# arrive inside the app with SHA-256 verification and safe fallback.
#
# Signing: independent keystore android/rahhal-world.keystore, generated
# locally on first build. Its password is NEVER written in any
# publishable file: it comes from $RAHHAL_KEYSTORE_PASS or from the
# gitignored android/.keystore-pass (randomly generated locally, 600).
# Keep both files safe and backed up: future APKs must use this same
# key or Android will refuse them as updates.
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
AND_DIR="$APP_DIR/android"
SDK="${ANDROID_SDK:-$HOME/workspace/android-sdk}"
JAVA_HOME="${JAVA_HOME:-$SDK/jdk17}"
BT="$SDK/build-tools/36.0.0"
PLATFORM="$SDK/platforms/android-36/android.jar"
export JAVA_HOME PATH="$JAVA_HOME/bin:$PATH"

[ -f "$APP_DIR/index.html" ] || {
  echo "ERROR: index.html missing — web UI not built yet; refusing to build an empty APK." >&2
  exit 1
}

# Refresh the OTA manifest so the bundled copy matches the web version,
# keeping its current version number unless OTA_VERSION overrides it.
if [ -z "${OTA_VERSION:-}" ] && [ -f "$APP_DIR/update.json" ]; then
  OTA_VERSION="$(python3 -c "import json;print(json.load(open('$APP_DIR/update.json'))['version'])")"
fi
python3 "$APP_DIR/tools/make-update-manifest.py" "${OTA_VERSION:-1}"

# Launcher icons from icons/icon.svg when available (placeholder otherwise).
python3 "$APP_DIR/tools/make-android-icons.py"

cd "$AND_DIR"
rm -rf assets build/classes build/dex
mkdir -p assets build/classes build/dex

# --- Web assets only (docs/tools/tests/android stay out of the APK) ---
for f in index.html privacy.html manifest.webmanifest sw.js update.json admin.html admin.webmanifest; do
  if [ -f "$APP_DIR/$f" ]; then cp "$APP_DIR/$f" assets/;
  else echo "WARN: $f missing, skipped" >&2; fi
done
for d in css js data icons flags; do
  if [ -d "$APP_DIR/$d" ]; then
    mkdir -p "assets/$d"
    cp -R "$APP_DIR/$d/." "assets/$d/"
  else echo "WARN: $d/ missing, skipped" >&2; fi
done
AUDIO_SRC="$AND_DIR/audio-src"
[ -d "$AND_DIR/audio-src-v130" ] && AUDIO_SRC="$AND_DIR/audio-src-v130"
if [ -d "$AUDIO_SRC" ]; then
  mkdir -p assets/audio
  cp -R "$AUDIO_SRC/." assets/audio/
  echo "audio: $(find assets/audio -type f | wc -l) files, $(du -sh assets/audio | cut -f1)"
fi
find assets -name '.*' -delete

# Asset sizes let MainActivity answer media Range requests.
python3 - <<'PY'
import json, os
sizes = {}
for root, _dirs, files in os.walk("assets"):
    for name in files:
        path = os.path.join(root, name)
        sizes[os.path.relpath(path, "assets")] = os.path.getsize(path)
with open("assets/asset-sizes.json", "w") as fh:
    json.dump(sizes, fh)
print(f"assets: {len(sizes)} files, {sum(sizes.values())} bytes")
PY

# --- Compile resources and link the APK shell with assets ---
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/app-unsigned.apk \
  -I "$PLATFORM" --manifest AndroidManifest.xml \
  -A assets -R build/res.zip --auto-add-overlay

# --- Compile Java and dex it ---
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$PLATFORM" \
  -d build/classes src/com/osama/rahhalworld/*.java
"$BT/d8" --lib "$PLATFORM" --min-api 24 --output build/dex \
  build/classes/com/osama/rahhalworld/*.class

# --- Add dex, align, sign with the Rahhal World keystore ---
cd build && zip -q app-unsigned.apk -j dex/classes.dex && cd ..
"$BT/zipalign" -f 4 build/app-unsigned.apk build/app-aligned.apk

KEYSTORE="rahhal-world.keystore"
PASS_FILE=".keystore-pass"
if [ -z "${RAHHAL_KEYSTORE_PASS:-}" ] && [ -f "$PASS_FILE" ]; then
  RAHHAL_KEYSTORE_PASS="$(cat "$PASS_FILE")"
fi
if [ ! -f "$KEYSTORE" ]; then
  if [ -z "${RAHHAL_KEYSTORE_PASS:-}" ]; then
    # First build: random local password, stored only in the gitignored file.
    RAHHAL_KEYSTORE_PASS="$(python3 -c 'import secrets;print(secrets.token_urlsafe(24))')"
    (umask 077 && printf '%s' "$RAHHAL_KEYSTORE_PASS" > "$PASS_FILE")
    echo "Generated $PASS_FILE (gitignored) — back it up with the keystore."
  fi
  export RAHHAL_KEYSTORE_PASS
  keytool -genkeypair -keystore "$KEYSTORE" -alias rahhal-world \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass:env RAHHAL_KEYSTORE_PASS -keypass:env RAHHAL_KEYSTORE_PASS \
    -dname "CN=Rahhal World, O=Rahhal Apps, C=SA"
  echo "Generated $KEYSTORE (gitignored) — back it up; losing it blocks updates."
fi
[ -n "${RAHHAL_KEYSTORE_PASS:-}" ] || {
  echo "ERROR: keystore exists but no password: set RAHHAL_KEYSTORE_PASS or restore android/.keystore-pass" >&2
  exit 1
}
export RAHHAL_KEYSTORE_PASS
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias rahhal-world \
  --ks-pass env:RAHHAL_KEYSTORE_PASS --key-pass env:RAHHAL_KEYSTORE_PASS \
  --out build/rahhal-world.apk build/app-aligned.apk
"$BT/apksigner" verify --verbose build/rahhal-world.apk
"$BT/aapt" dump badging build/rahhal-world.apk | head -5
ls -la build/rahhal-world.apk
