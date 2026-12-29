#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
# Use a runner simulator only. Never connect to a physical device or sign.
kind=${1:-iPhone}
device=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
pool=json.load(sys.stdin)["devices"]
versions=sorted((v for v in pool if ".iOS-" in v and int(v.split(".iOS-")[-1].split("-")[0]) >= 17),reverse=True)
print(next(d["udid"] for v in versions for d in pool[v] if d["name"].startswith(sys.argv[1])))' "$kind")
echo "Testing on $kind ($device)"
result="$PWD/dist/$kind.xcresult"
capture(){
  xcrun simctl io "$device" screenshot "dist/$kind.png" || true
  xcrun simctl shutdown "$device" || true
  if test -d "$result"; then
    xcrun xcresulttool export attachments --path "$result" --output-path "dist/$kind-shots" || true
  fi
}
trap capture EXIT
xcrun simctl bootstatus "$device" -b
xcodebuild -project mobile/ios/FloraFold.xcodeproj -scheme FloraFold -derivedDataPath "$PWD/dist/xcode" \
  -configuration Debug -resultBundlePath "$result" -destination "platform=iOS Simulator,id=$device" -parallel-testing-enabled NO -test-timeouts-enabled YES -maximum-test-execution-time-allowance 240 test
