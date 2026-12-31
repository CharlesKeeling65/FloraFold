#!/bin/bash
# Dedicated, disposable runner only. No personal devices or signing identities.
set -euo pipefail
cd "$(dirname "$0")/../.."
test "${GITHUB_ACTIONS:-}" = true
test "${FLORAFOLD_RUNNER:-}" = github-hosted
sdk=${ANDROID_HOME:?}
tools=$sdk/build-tools/36.0.0
android=$sdk/platforms/android-36/android.jar
image='system-images;android-35;google_apis;x86_64'
build=$(mktemp -d)
mkdir -p "$build/classes" "$build/dex"
# Prepare an authentic v0.11 library in the emulator before the in-place update.
# Both builds are signed with the same one-time instrumentation key.
previous=703dfab4a9c1a43f91358a31c8651c1f2571399a
test "$(git rev-parse 'v0.11.0^{commit}')" = "$previous"
mkdir -p "$build/previous/dist"
git archive "$previous" docs mobile studio/src tools package.json | tar -x -C "$build/previous"
ln -s "$PWD/node_modules" "$build/previous/node_modules"
(cd "$build/previous" && node mobile/package.mjs && bash mobile/android/build.sh)
cp "$build/previous/dist/mobile/FloraFold-0.11.0-android-unsigned.apk" "$build/previous.apk"
export ANDROID_USER_HOME="$build/device"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
export ANDROID_EMULATOR_HOME="$ANDROID_USER_HOME"
mkdir -p "$ANDROID_AVD_HOME"
export PATH="$sdk/cmdline-tools/latest/bin:$sdk/platform-tools:$sdk/emulator:$PATH"
if ! test -w /dev/kvm; then
  sudo chgrp "$(id -g)" /dev/kvm
  sudo chmod g+rw /dev/kvm
fi
sdkmanager "$image" > "$build/sdk.log"
echo no | avdmanager create avd --name flora --package "$image" --device pixel_6 --path "$ANDROID_AVD_HOME/flower.avd"
avdmanager list avd
emulator -list-avds | grep -x flora
emulator -avd flora -no-window -gpu lavapipe -no-audio -no-snapshot -no-boot-anim -cores 2 -memory 4096 > "$build/emulator.log" 2>&1 &
emulator_pid=$!
trap 'tail -20 "$build/emulator.log"; kill "$emulator_pid" || true' EXIT
"$tools/aapt2" link -I "$android" --manifest mobile/android/test/AndroidManifest.xml -o "$build/check.apk"
javac -encoding UTF-8 --release 8 -classpath "$android" -d "$build/classes" mobile/android/test/*.java
jar cf "$build/check.jar" -C "$build/classes" .
"$tools/d8" --release --min-api 29 --lib "$android" --output "$build/dex" "$build/check.jar"
(cd "$build/dex" && zip -q "$build/check.apk" classes.dex)
keytool -genkeypair -keystore "$build/temp.p12" -alias smoke -keyalg RSA -storepass testing -validity 1 -dname "CN=Simulator"
for apk in dist/mobile/*-unsigned.apk "$build/check.apk" "$build/previous.apk"; do
  "$tools/apksigner" sign --ks "$build/temp.p12" --ks-pass pass:testing --out "$build/signed-$(basename "$apk")" "$apk" || exit 1
done
kill -0 "$emulator_pid"
timeout 150 adb wait-for-device
timeout 150 bash -c 'until adb shell getprop sys.boot_completed | grep -q 1; do sleep 2; done'
adb shell input keyevent 82
adb shell wm size 720x1560
adb shell wm density 320
adb shell settings put system screen_off_timeout 600000
adb shell cmd connectivity airplane-mode enable
adb install --no-incremental "$build/signed-previous.apk"
adb install --no-incremental "$build/signed-check.apk"
adb logcat -c
adb logcat -v brief AndroidRuntime:E chromium:W ActivityManager:W WebViewFactory:I '*:S' >"$build/diagnostics" 2>&1 &
for reopen in no yes restored; do
  if test "$reopen" = yes; then
    adb install --no-incremental -r "$build"/signed-FloraFold-*-unsigned.apk
  fi
  echo "Check after restart: $reopen"
  status=0
  timeout 300 adb shell am instrument -w -r -e reopen "$reopen" io.github.charleskeeling65.florafold.test/.Offline | tee "$build/result" || status=$?
  if ! grep -q FLORAFOLD_OFFLINE_OK "$build/result"; then
    echo "Instrumentation exited with $status"
    adb devices
    free -m
    df -h "$build"
    if ! kill -0 "$emulator_pid" 2>/dev/null; then
      echo "The virtual device process stopped."
    else
      timeout 10 adb exec-out screencap -p >dist/android-current.png || true
    fi
    tail -40 "$build/diagnostics" | cut -c1-320
    tail -75 "$build/emulator.log" | grep -iE 'fatal|crash|failed|error' || true
    exit 1
  fi
  case "$reopen" in
    no) scenes="window editor" ;;
    yes) scenes="reopened album photo" ;;
    restored) scenes="restored restored-album" ;;
  esac
  for scene in $scenes; do
    adb pull "/sdcard/Android/data/io.github.charleskeeling65.florafold/files/android-$scene.png" dist/
    test -s "dist/android-$scene.png"
  done
  adb shell am force-stop io.github.charleskeeling65.florafold
done
