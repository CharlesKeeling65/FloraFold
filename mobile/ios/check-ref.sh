#!/bin/bash
# The two-platform workflow listens for v*.*.*. This tag cannot match it.
set -euo pipefail
cd "$(dirname "$0")/../.."
test "${GITHUB_REPOSITORY:?}" = CharlesKeeling65/FloraFold
test "${GITHUB_EVENT_NAME:?}" = push
case "${GITHUB_REF:?}" in
  refs/heads/release/0.12.0-ios|refs/tags/ios-v0.12.0) ;;
  *) exit 1 ;;
esac
base=703dfab4a9c1a43f91358a31c8651c1f2571399a
commit=$(git rev-parse --verify HEAD)
test "$commit" = "$(git rev-parse --verify "${GITHUB_SHA:?}^{commit}")"
test "$commit" = "$(git rev-parse --verify "$GITHUB_REF^{commit}")"
test "$commit" = "$(git rev-parse --verify refs/remotes/origin/release/0.12.0-ios)"
test "$base" = "$(git rev-parse --verify 'refs/tags/v0.11.0^{commit}')"
test "$commit" != "$base"
git merge-base --is-ancestor "$base" "$commit"
test -z "$(git rev-list --merges "$base..$commit")"
# Check every commit, including anything removed again before the final tag.
for revision in $(git rev-list "$base..$commit"); do
  git diff --quiet "$revision^" "$revision" -- docs mobile/android mobile/web \
    .github/workflows/mobile.yml mobile/publish.sh mobile/release.md share media
  git diff-tree -r --no-commit-id --name-only --no-renames "$revision" | while IFS= read -r file; do
    case "$file" in
      .github/workflows/ios-release.yml|.gitignore|AGENTS.md|build.mjs|package.json|package-lock.json|\
      mobile/files.mjs|mobile/ios/*.md|mobile/ios/*.py|mobile/ios/*.sh|mobile/ios/*.swift|\
      mobile/ios/FloraFold.xcodeproj/project.pbxproj|planning/*.md|planning/traceability.csv|\
      studio/src/*.css|studio/src/*.js|tests/transfer.test.js|tools/test-library-export.swift|\
      tools/transfer-*.cjs|tools/transfer-presets.mjs|tools/album-storage.cjs|\
      tools/room-check.cjs|tools/works-check.cjs) ;;
      *) echo "Unreviewed release path: $file" >&2; exit 1 ;;
    esac
  done
done
echo "Verified isolated iOS release at $commit"
