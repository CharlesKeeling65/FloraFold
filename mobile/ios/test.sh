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
xcrun simctl bootstatus "$device" -b
trap 'xcrun simctl io "$device" screenshot "dist/$kind.png" || true' EXIT
xcodebuild -project mobile/ios/FloraFold.xcodeproj -scheme FloraFold -derivedDataPath "$PWD/dist/xcode" \
  -configuration Debug -destination "platform=iOS Simulator,id=$device" -parallel-testing-enabled NO test
