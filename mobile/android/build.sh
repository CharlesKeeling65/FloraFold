#!/bin/bash
# Build with the standard, preinstalled Android SDK and JDK, no Gradle plugins.
set -euo pipefail
cd "$(dirname "$0")/../.."
version=$(node -p 'require("./package.json").version')
code=$(node -p 'require("./package.json").version.split(".").reduce((v,n)=>v*100+Number(n),0)')
sdk=${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK}
tools=$sdk/build-tools/36.0.0
android=$sdk/platforms/android-36/android.jar
assets=mobile/ios/Studio
test -f "$assets/files.json"
build=$(mktemp -d)
out=$PWD/dist/mobile
mkdir -p "$out" "$build/classes" "$build/res/drawable-nodpi" "$build/dex"
cp mobile/icon-512.png "$build/res/drawable-nodpi/florafold.png"
"$tools/aapt2" compile --dir "$build/res" -o "$build/res.zip"
"$tools/aapt2" link -I "$android" --version-code "$code" --version-name "$version" \
  --manifest mobile/android/AndroidManifest.xml -A "$assets" -o "$build/base.apk" "$build/res.zip"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$android" -d "$build/classes" mobile/android/*.java
jar cf "$build/studio.jar" -C "$build/classes" .
"$tools/d8" --release --min-api 29 --lib "$android" --output "$build/dex" "$build/studio.jar"
(cd "$build/dex" && zip -q "$build/base.apk" classes.dex)
apk="$out/FloraFold-$version-android-unsigned.apk"
"$tools/zipalign" -P 16 -f 4 "$build/base.apk" "$apk"
"$tools/zipalign" -c -P 16 4 "$apk"
"$tools/aapt2" dump badging "$apk" > "$build/info.txt"
grep "^package: name='io.github.charleskeeling65.florafold' versionCode='$code' versionName='$version'" "$build/info.txt"
if grep -q '^uses-permission' "$build/info.txt"; then echo 'Review unexpected permission'; exit 1; fi
unzip -tq "$apk"
ls -lh "$apk"
