#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
kind=${1:?Pass iPhone or iPad}
case "$kind" in
  iPhone|iPad) ;;
  *) exit 2 ;;
esac
# Run only on a fresh hosted simulator. Never read a developer's existing app.
test "${GITHUB_ACTIONS:-}" = true
test "${FLORAFOLD_RUNNER:-}" = github-hosted
python3 mobile/ios/release.py verify
device=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
pool=json.load(sys.stdin)["devices"]
versions=sorted((v for v in pool if ".iOS-" in v and int(v.split(".iOS-")[-1].split("-")[0]) >= 17),reverse=True)
print(next(d["udid"] for v in versions for d in pool[v] if d["name"].startswith(sys.argv[1])))' "$kind")
echo "Testing $kind in iOS Simulator"
out="$PWD/dist/test-$kind"
mkdir "$out"
trap 'xcrun simctl shutdown "$device" || true' EXIT
xcrun simctl bootstatus "$device" -b
# Smoke-test the actual binary, then run the UI tests from the distributed
# source ZIP in a new DerivedData directory. Neither build sees local files.
unzip -q dist/mobile/FloraFold-0.12.0-iOS-Simulator.zip -d "$out"
unzip -q dist/mobile/FloraFold-0.12.0-iOS-Xcode.zip -d "$out"
app=io.github.charleskeeling65.florafold
xcrun simctl install "$device" "$out/FloraFold.app"
xcrun simctl launch "$device" "$app"
installed=$(xcrun simctl get_app_container "$device" "$app" app)
cmp "$out/FloraFold/Studio/files.json" "$installed/Studio/files.json"
xcrun simctl terminate "$device" "$app"
xcodebuild -project "$out/FloraFold/FloraFold.xcodeproj" -scheme FloraFold \
  -derivedDataPath "$out/DerivedData" -resultBundlePath "$out/Tests.xcresult" \
  -configuration Debug -destination "platform=iOS Simulator,id=$device" \
  -parallel-testing-enabled NO -test-timeouts-enabled YES \
  -maximum-test-execution-time-allowance 240 \
  -only-testing:FloraFoldUITests/OfflineUITests/testWindowsill test
# A filter accidentally selecting zero tests must not satisfy the release gate.
xcrun xcresulttool get test-results summary --path "$out/Tests.xcresult" |
  python3 -c '
import json,sys
s=json.load(sys.stdin)
if s.get("passedTests",0)<1 or s.get("failedTests",1)!=0 or s.get("skippedTests",0)!=0:
    sys.exit("The requested UI test did not complete")
print("PASS",sys.argv[1],s["passedTests"],"UI tests")' "$kind"
