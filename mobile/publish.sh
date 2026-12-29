#!/bin/bash
# Release only reviewed main-line tags. No unverified or unsigned APK, no
# credentials in the source bundle and no replacement of published releases.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p 'require("./package.json").version')
tag=v$version
test "${GITHUB_REF:?}" = "refs/tags/$tag"
git merge-base --is-ancestor "${GITHUB_SHA:?}" origin/main
test "$(git rev-parse "$tag^{commit}")" = "$(git rev-parse HEAD)"
base=FloraFold-$version
out=dist/mobile
files=("$base-android.apk" "$base-iOS-Xcode.zip" "$base-iOS-unsigned.ipa" "$base-iOS-Simulator.zip" android-signature.txt)
if ! gh release view "$tag" --json isDraft,assets > dist/release.json; then
  gh release create "$tag" --verify-tag --draft --title "FloraFold $tag" --notes-file mobile/release.md
  gh release view "$tag" --json isDraft,assets > dist/release.json
fi
# A locally signed file can be handed back via a draft. Fail closed if the
# release is public or contains anything besides expected build outputs.
python3 - "${files[@]}" SHA256SUMS <<'PY'
import json, sys
release = json.load(open("dist/release.json"))
if not release["isDraft"] or any(a["name"] not in sys.argv[1:] for a in release["assets"]):
    raise SystemExit("Not a FloraFold release draft")
PY
if test ! -e "$out/$base-android.apk"; then
  if ! gh release download "$tag" -p "$base-android.apk" -D "$out"; then
    echo "::error::Offline signing required. Upload only the signed APK to the draft, then rerun the publish job. See mobile/README.md."
    exit 1
  fi
fi
bash mobile/android/verify.sh
# Both jobs already compared every byte with the bundled runtime. Check all
# four distribution archives again as a set, using Android's tested manifest.
mkdir -p mobile/ios/Studio
unzip -p "$out/$base-android-unsigned.apk" assets/files.json >mobile/ios/Studio/files.json
python3 mobile/validate.py
(cd "$out" && sha256sum "${files[@]}" > SHA256SUMS && sha256sum --check SHA256SUMS)
(cd "$out" && gh release upload "$tag" "${files[@]}" SHA256SUMS --clobber)
gh release edit "$tag" --title "FloraFold $tag · 移动工作室" --notes-file mobile/release.md --draft=false --latest
