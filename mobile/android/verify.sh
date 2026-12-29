#!/bin/bash
# Confirm the signed release has exactly the files tested by the Android job.
set -euo pipefail
cd "$(dirname "$0")/../.."
tools="${ANDROID_HOME:?}/build-tools/36.0.0"
version=$(node -p 'require("./package.json").version')
base="dist/mobile/FloraFold-$version-android"
"$tools/apksigner" verify --verbose --print-certs "$base.apk" | tee dist/mobile/android-signature.txt
fingerprint=$(awk '/^Signer #1 certificate SHA-256 digest:/ {print $NF}' dist/mobile/android-signature.txt)
test "$(cat mobile/android/cert.sha256)" = "$fingerprint"
"$tools/zipalign" -c -P 16 4 "$base.apk"
python3 - "$base" <<'PY'
import sys, zipfile
base = sys.argv[1]
with zipfile.ZipFile(base+'-unsigned.apk') as plain, zipfile.ZipFile(base+'.apk') as signed:
    if sorted(plain.namelist()) != sorted(signed.namelist()):
        raise SystemExit("APK contents differ from this build")
    for name in plain.namelist():
        if plain.read(name) != signed.read(name):
            raise SystemExit("Unexpected change to " + name)
print('All signed files match the tested Android package')
PY
