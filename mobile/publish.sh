#!/bin/bash
# Only the stable main-line tag can publish its own tested package set.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p 'require("./package.json").version')
tag=v$version
test "${GITHUB_REF:?}" = "refs/tags/$tag"
test "${GITHUB_REPOSITORY:?}" = CharlesKeeling65/FloraFold
export GH_REPO="$GITHUB_REPOSITORY"
git merge-base --is-ancestor "${GITHUB_SHA:?}" origin/main
test "$(git rev-parse "$tag^{commit}")" = "$(git rev-parse HEAD)"
test "$(git rev-parse "$GITHUB_SHA^{commit}")" = "$(git rev-parse HEAD)"
base=FloraFold-$version
out=dist/mobile
apk=$base-android.apk
title="FloraFold $tag · 移动工作室"
files=("$apk" android-signature.txt)
if test "$version" = 0.12.0; then
  test "$(gh release view ios-v0.12.0 --json targetCommitish,isDraft --jq 'select(.isDraft == false) | .targetCommitish')" = 0664710582319abf22f55720594b86cfe393c114
  title="FloraFold $tag · 作品库迁移与 Android 离线版"
else
  files+=("$base-iOS-Xcode.zip" "$base-iOS-unsigned.ipa" "$base-iOS-Simulator.zip")
fi
if ! gh release view "$tag" --json isDraft,assets > dist/release.json; then
  gh release create "$tag" --verify-tag --draft --target "$(git rev-parse HEAD)" \
    --title "$title" --notes-file mobile/release.md
fi
# Only the signed APK is handed back by the maintainer. Never request the key.
# If the deadline expires the release stays a draft. Re-run this job only.
if ! test -e "$out/$apk"; then
  echo "Waiting for the locally signed APK in the $tag draft."
  for attempt in {1..60}; do
    result=$(gh release view "$tag" --json isDraft,assets --jq \
      "select(.isDraft) | [.assets[] | select(.name==\"$apk\" and .state==\"uploaded\")] | length")
    if test "$result" = 1; then
      gh release download "$tag" -p "$apk" -D "$out"
      break
    fi
    sleep 12
  done
fi
test -s "$out/$apk" || { echo "::error::Return the signed APK to this draft and rerun the publish job."; exit 1; }
bash mobile/android/verify.sh
mkdir -p mobile/ios/Studio
unzip -p "$out/$base-android-unsigned.apk" assets/files.json >mobile/ios/Studio/files.json
python3 mobile/validate.py
(cd "$out" && sha256sum "${files[@]}" > SHA256SUMS && sha256sum --check SHA256SUMS)
files+=(SHA256SUMS)
gh release view "$tag" --json isDraft,assets >dist/release.json
python3 - "${files[@]}" <<'PY'
import json, sys
release = json.load(open("dist/release.json"))
if not release["isDraft"] or any(a["name"] not in sys.argv[1:] for a in release["assets"]):
    raise SystemExit("Unexpected assets or already published")
PY
# Do not replace anything on retries. Confirm every uploaded byte before release.
for file in "${files[@]}"; do
  if ! jq -e --arg name "$file" '.assets[] | select(.name == $name)' dist/release.json >/dev/null; then
    gh release upload "$tag" "$out/$file"
  fi
done
mkdir dist/release-check
gh release download "$tag" -D dist/release-check
diff -u <(printf '%s\n' "${files[@]}" | sort) <(ls -1A dist/release-check | sort)
for file in "${files[@]}"; do cmp "$out/$file" "dist/release-check/$file"; done
(cd dist/release-check && sha256sum --check SHA256SUMS)
test "$(gh release view "$tag" --json isDraft --jq .isDraft)" = true
test "$(gh api "repos/$GH_REPO/git/ref/tags/$tag" --jq .object.sha)" = "$(git rev-parse "refs/tags/$tag")"
gh release edit "$tag" --verify-tag --title "$title" --notes-file mobile/release.md --draft=false --latest
test "$(gh release view "$tag" --json isDraft --jq .isDraft)" = false
