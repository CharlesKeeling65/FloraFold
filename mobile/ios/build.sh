#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p dist/mobile
version=$(node -p 'require("./package.json").version')
build=$(node -p 'require("./package.json").version.split(".").reduce((v,n)=>v*100+Number(n),0)')
bundle="FloraFold-$version-iOS"
derived=$PWD/dist/xcode
common=(-project mobile/ios/FloraFold.xcodeproj -scheme FloraFold -derivedDataPath "$derived" CURRENT_PROJECT_VERSION="$build" MARKETING_VERSION="$version")
test -e mobile/ios/Studio/files.json
xcodebuild -version
xcodebuild "${common[@]}" -configuration Release -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
# These builds deliberately contain no identity or device profile. Users must
# sign with their own Apple team before installing the ARM64 device package.
app="$derived/Build/Products/Release-iphoneos/FloraFold.app"
test -x "$app/FloraFold"
test ! -f "$app/embedded.mobileprovision"
test -f "$app/Studio/index.html"
xcrun lipo -verify_arch arm64 "$app/FloraFold"
test "$(plutil -extract CFBundleShortVersionString raw "$app/Info.plist")" = "$version"
out=$PWD/dist/mobile
stage=$(mktemp -d)
mkdir -p "$stage/Payload"
ditto "$app" "$stage/Payload/FloraFold.app"
(cd "$stage" && zip -qy -r "$out/$bundle-unsigned.ipa" Payload)
# Include a source project with its complete local assets for Xcode Personal Team.
mkdir -p "$stage/FloraFold"
cp -R mobile/ios/{App,Assets.xcassets,FloraFold.xcodeproj,Info.plist,Studio,Tests} "$stage/FloraFold/"
cp LICENSE mobile/README.md "$stage/FloraFold/"
(cd "$stage" && zip -qy -r "$out/$bundle-Xcode.zip" FloraFold -x '*/xcuserdata/*')
xcodebuild "${common[@]}" -configuration Debug -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
sim="$derived/Build/Products/Debug-iphonesimulator/FloraFold.app"
test -x "$sim/FloraFold"
ditto -c -k --keepParent "$sim" "$out/$bundle-Simulator.zip"
ls -lh dist/mobile
