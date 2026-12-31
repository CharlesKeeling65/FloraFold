#!/bin/bash
# On a maintainer's machine with the Android SDK and GitHub CLI, sign only
# the exact APK built for a local, reviewed release tag. Never upload a key.
set -euo pipefail
cd "$(dirname "$0")/../.."
repo=CharlesKeeling65/FloraFold
run=${1:?Provide the numeric Actions run ID}
key=${2:?Provide the path of the private PKCS12 file}
pass=${3:?Provide the path of the password file}
[[ "$run" =~ ^[0-9]+$ ]]
test -f "$key" && test -f "$pass"
version=$(node -p 'require("./package.json").version')
tag=v$version
sha=$(git rev-parse "$tag^{commit}")
test "$sha" = "$(git rev-parse HEAD)"
git diff --quiet HEAD
git merge-base --is-ancestor "$sha" origin/main
meta=$(gh api "repos/$repo/actions/runs/$run" --jq '[.event,.head_sha,.head_branch,.path]|join(" ")')
test "$meta" = "push $sha $tag .github/workflows/mobile.yml"
test "$(gh api "repos/$repo/actions/runs/$run/jobs" --jq '.jobs[]|select(.name=="Android offline APK")|.conclusion')" = success
apk="FloraFold-$version-android"
mkdir -p dist/mobile
incoming=$(mktemp -d dist/action.XXXXXXXX)
gh run download "$run" -R "$repo" -n android-build -D "$incoming"
cp "$incoming/$apk-unsigned.apk" dist/mobile/
# Validate the fetched runtime before granting access to a signing identity.
mkdir -p mobile/ios/Studio
unzip -p "$incoming/$apk-unsigned.apk" assets/files.json > "$incoming/files.json"
if test -e mobile/ios/Studio/files.json; then
  cmp "$incoming/files.json" mobile/ios/Studio/files.json
else
  cp "$incoming/files.json" mobile/ios/Studio/files.json
fi
python3 mobile/validate.py
tools="${ANDROID_HOME:?}/build-tools/36.0.0"
"$tools/apksigner" sign --ks "$key" --ks-type PKCS12 --ks-key-alias florafold \
  --ks-pass "file:$pass" --key-pass "file:$pass" --v1-signing-enabled false \
  --v4-signing-enabled false --out "dist/mobile/$apk.apk" "dist/mobile/$apk-unsigned.apk"
bash mobile/android/verify.sh
if ! gh release view "$tag" -R "$repo" >/dev/null 2>&1; then
  gh release create "$tag" -R "$repo" --draft --verify-tag --title "FloraFold $tag" --notes-file mobile/release.md
fi
test "$(gh release view "$tag" -R "$repo" --json isDraft --jq .isDraft)" = true
gh release upload "$tag" -R "$repo" "dist/mobile/$apk.apk"
echo "Signed APK returned to draft. The publish job verifies it before distribution."
