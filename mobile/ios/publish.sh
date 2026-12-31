#!/bin/bash
# Only this step has release write permission. Never edit an existing draft
# or public release, never replace Android and never move the Latest badge.
set -euo pipefail
cd "$(dirname "$0")/../.."
test "${GITHUB_REF:?}" = refs/tags/ios-v0.12.0
bash mobile/ios/check-ref.sh
test "${GITHUB_ACTIONS:-}" = true
: "${GH_TOKEN:?A job-scoped token is required}"
export GH_REPO="$GITHUB_REPOSITORY"
tag=ios-v0.12.0
base=FloraFold-0.12.0-iOS
out=dist/mobile
files=("$base-unsigned.ipa" "$base-Simulator.zip" "$base-Xcode.zip" SHA256SUMS)
# A stale checkout or a moved tag must not create a release.
expected=$(git rev-parse HEAD)
tag_object=$(git rev-parse --verify "$GITHUB_REF")
test "$(gh api "repos/$GH_REPO/git/ref/tags/$tag" --jq .object.sha)" = "$tag_object"
test "$(gh api "repos/$GH_REPO/git/ref/heads/release/0.12.0-ios" --jq .object.sha)" = "$expected"
if gh release view "$tag" --json tagName >/dev/null 2>&1; then
  echo "A release or draft already exists. Inspect it without overwriting it." >&2
  exit 1
fi
python3 mobile/ios/release.py verify
echo "${CHECKSUM_DIGEST:?}  $out/SHA256SUMS" | sha256sum -c -
assets=()
for name in "${files[@]}"; do assets+=("$out/$name"); done
gh release create "$tag" "${assets[@]}" --verify-tag --draft --latest=false \
  --target "$expected" --title 'FloraFold 0.12.0 · iPhone 与 iPad 通用版' \
  --notes-file mobile/ios/release.md
# Compare the uploaded copies before the draft can go public.
gh release view "$tag" --json tagName,isDraft,assets >dist/ios-draft.json
python3 - "$tag" "${files[@]}" <<'PY'
import json, sys
from pathlib import Path
data = json.loads(Path('dist/ios-draft.json').read_bytes())
if (data['tagName'] != sys.argv[1] or not data['isDraft'] or
        sorted(a['name'] for a in data['assets']) != sorted(sys.argv[2:])):
    raise SystemExit('Unexpected iOS draft')
PY
mkdir dist/ios-readback
gh release download "$tag" --dir dist/ios-readback
for name in "${files[@]}"; do cmp "$out/$name" "dist/ios-readback/$name"; done
(cd dist/ios-readback && sha256sum -c SHA256SUMS)
test "$(gh api "repos/$GH_REPO/git/ref/tags/$tag" --jq .object.sha)" = "$(git rev-parse --verify "$GITHUB_REF")"
gh release edit "$tag" --verify-tag --draft=false --latest=false
test "$(gh release view "$tag" --json isDraft --jq .isDraft)" = false
