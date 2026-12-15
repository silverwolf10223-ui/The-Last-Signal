#!/usr/bin/env bash
set -euo pipefail
apk=output/NightFall-Worlds-v0.14.1.apk
package=com.nightfall.survival
adb shell getprop ro.build.version.sdk | grep '^36'
adb shell getprop ro.build.version.release
adb shell pm uninstall "$package" || true
adb logcat -c
adb install --no-streaming "$apk" | tee /tmp/nightfall-install.log
grep -Fx Success /tmp/nightfall-install.log
adb shell pm path "$package" | grep '^package:'
adb shell am start -W -n "$package/.MainActivity" | tee /tmp/nightfall-start.log
grep -i 'Status: ok' /tmp/nightfall-start.log
# Allow bundled assets to extract and initial WebView to open.
for i in $(seq 1 45); do
  adb shell pidof "$package" > /tmp/nightfall-pid || true
  if [ -s /tmp/nightfall-pid ]; then
    adb shell uiautomator dump /sdcard/nightfall-window.xml >/dev/null 2>&1 || true
    adb shell cat /sdcard/nightfall-window.xml > /tmp/nightfall-window.xml || true
    if grep -qiE 'Continue adventure|Character creator|New adventure|Load' /tmp/nightfall-window.xml && ! grep -qi 'Checking offline game files' /tmp/nightfall-window.xml; then break; fi
  fi
  sleep 2
done
adb shell pidof "$package"
adb shell dumpsys activity activities | grep -E 'mResumedActivity|topResumedActivity' | grep "$package"
adb logcat -d -s AndroidRuntime:E > /tmp/nightfall-crashes.log
cat /tmp/nightfall-crashes.log
if grep -q "Process: $package," /tmp/nightfall-crashes.log; then exit 1; fi
# Require rendered menu, not merely the presence of a process.
grep -qiE 'Continue adventure|Character creator|New adventure|Load' /tmp/nightfall-window.xml
if grep -qiE 'Game content error|Checking offline game files' /tmp/nightfall-window.xml; then exit 1; fi
adb exec-out screencap -p > output/Android-16-Launch.png
echo 'PASS Android 16 clean install, process launch and game menu'
