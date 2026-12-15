#!/usr/bin/env bash
set -euo pipefail
package=com.nightfall.survival
mkdir -p diagnostics
adb shell getprop ro.build.version.sdk
adb shell dumpsys webviewupdate > diagnostics/webview.txt
adb logcat -c
adb install --no-streaming output/NightFall-Worlds-v0.15.apk | tee diagnostics/install.txt
grep -Fx Success diagnostics/install.txt
adb shell am start -W -n "$package/.MainActivity" | tee diagnostics/start.txt
grep -i 'Status: ok' diagnostics/start.txt
ready=0
for i in $(seq 1 24); do
  adb shell rm -f /sdcard/nightfall-window.xml || true
  timeout 20 adb shell uiautomator dump /sdcard/nightfall-window.xml || true
  adb shell cat /sdcard/nightfall-window.xml > diagnostics/window.xml || true
  if grep -qiE 'Continue adventure|Character creator|New adventure|Load saves' diagnostics/window.xml && ! grep -qiE 'Checking offline game files|Game content error' diagnostics/window.xml; then ready=1; break; fi
  if grep -qiE 'Game content error|Unfortunately.*stopped|keeps stopping' diagnostics/window.xml; then break; fi
  sleep 3
done
adb exec-out screencap -p > diagnostics/launch.png
adb shell dumpsys activity activities > diagnostics/activity.txt
adb logcat -d -v brief > diagnostics/logcat.txt
echo 'Final accessibility tree:'
cat diagnostics/window.xml
echo 'Relevant runtime logs:'
grep -iE 'AndroidRuntime|chromium|NightFall|Uncaught|FATAL EXCEPTION|WebViewFactory|Content error' diagnostics/logcat.txt | tail -150 || true
adb shell pidof "$package"
grep -E 'topResumedActivity|mResumedActivity' diagnostics/activity.txt | grep "$package"
if grep -q "Process: $package," diagnostics/logcat.txt; then exit 1; fi
test "$ready" = 1
echo 'PASS: installed, resumed, game menu present'
