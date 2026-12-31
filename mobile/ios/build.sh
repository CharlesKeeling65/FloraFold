#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
version=$(node -p 'require("./package.json").version')
test "$version" = 0.12.0
out="$PWD/dist/mobile"
stage="$PWD/dist/ios-package"
derived="$PWD/dist/xcode"
bundle="FloraFold-$version-iOS"
common=(-project mobile/ios/FloraFold.xcodeproj -scheme FloraFold
        -derivedDataPath "$derived" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO
        DEVELOPMENT_TEAM=)
# Only package the reviewed project and the runtime rebuilt in this checkout.
python3 mobile/ios/release.py source
xcodebuild -version
xcodebuild "${common[@]}" -configuration Release -destination 'generic/platform=iOS' ARCHS=arm64 build
app="$derived/Build/Products/Release-iphoneos/FloraFold.app"
test -x "$app/FloraFold"
test ! -e "$app/embedded.mobileprovision"
test ! -e "$app/_CodeSignature"
xcrun lipo "$app/FloraFold" -verify_arch arm64
mkdir "$stage"
mkdir "$stage/Payload"
ditto "$app" "$stage/Payload/FloraFold.app"
(cd "$stage" && zip -qy -r "$out/$bundle-unsigned.ipa" Payload)

xcodebuild "${common[@]}" -configuration Debug -destination 'generic/platform=iOS Simulator' ONLY_ACTIVE_ARCH=NO build
sim="$derived/Build/Products/Debug-iphonesimulator/FloraFold.app"
test -x "$sim/FloraFold"
xcrun lipo "$sim/FloraFold" -verify_arch arm64
(cd "$(dirname "$sim")" && zip -qy -r "$out/$bundle-Simulator.zip" FloraFold.app)
python3 mobile/ios/release.py seal
