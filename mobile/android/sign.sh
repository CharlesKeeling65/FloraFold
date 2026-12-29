#!/bin/bash
# Private material arrives via environment only. Do not print the environment.
set -euo pipefail
cd "$(dirname "$0")/../.."
tools="${ANDROID_HOME:?}/build-tools/36.0.0"
version=$(node -p 'require("./package.json").version')
input="dist/mobile/FloraFold-$version-android-unsigned.apk"
apk="dist/mobile/FloraFold-$version-android.apk"
umask 077
private=$(mktemp -d)
trap 'rm -f "$private/key.p12"; rmdir "$private"' EXIT
printf '%s' "${FLORAFOLD_KEYSTORE:?}" | base64 --decode > "$private/key.p12"
unset FLORAFOLD_KEYSTORE
"$tools/apksigner" sign --ks "$private/key.p12" --ks-type PKCS12 \
  --ks-key-alias florafold --ks-pass env:FLORAFOLD_KEY_PASSWORD \
  --key-pass env:FLORAFOLD_KEY_PASSWORD --v4-signing-enabled false --out "$apk" "$input"
unset FLORAFOLD_KEY_PASSWORD
"$tools/apksigner" verify --verbose --print-certs "$apk" | tee dist/mobile/android-signature.txt
fingerprint=$(awk '/^Signer #1 certificate SHA-256 digest:/ {print $NF}' dist/mobile/android-signature.txt)
test "${FLORAFOLD_CERT_SHA256:?}" = "$fingerprint"
"$tools/zipalign" -c -P 16 4 "$apk"
