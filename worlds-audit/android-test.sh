#!/usr/bin/env bash
set -euo pipefail
package=com.nightfall.survival
mkdir -p diagnostics
adb shell getprop ro.build.version.sdk
adb logcat -c
adb install --no-streaming output/NightFall-Worlds-internal.apk | tee diagnostics/install.txt
grep -Fx Success diagnostics/install.txt
adb shell svc wifi disable
adb shell svc data disable
adb shell am start -W -n "$package/.MainActivity" | tee diagnostics/start.txt
grep -i 'Status: ok' diagnostics/start.txt
wait_menu(){
 local ready=0
 for i in $(seq 1 30); do
   adb shell rm -f /sdcard/nightfall-window.xml || true
   timeout 20 adb shell uiautomator dump /sdcard/nightfall-window.xml || true
   adb shell cat /sdcard/nightfall-window.xml > diagnostics/window.xml || true
   if grep -qiE 'Continue adventure|Character creator|New adventure|Load saves' diagnostics/window.xml && ! grep -qiE 'Checking offline game files|Game content error' diagnostics/window.xml; then ready=1; break; fi
   if grep -qiE 'Game content error|Unfortunately.*stopped|keeps stopping' diagnostics/window.xml; then break; fi
   sleep 2
 done
 cat diagnostics/window.xml
 test "$ready" = 1
}
tap_text(){
 local label="$1" xy
 xy=$(python - "$label" <<'PY'
import sys,re,xml.etree.ElementTree as E
label=sys.argv[1]
root=E.parse('diagnostics/window.xml').getroot()
for n in root.iter('node'):
 if label in n.get('text','') or label in n.get('content-desc',''):
  a=list(map(int,re.findall(r'\d+',n.get('bounds',''))))
  if len(a)==4 and a[2]>a[0] and a[3]>a[1]:
   print((a[0]+a[2])//2,(a[1]+a[3])//2);break
else:raise SystemExit('Missing accessible target: '+label)
PY
 )
 adb shell input tap $xy
}
wait_menu
echo 'PASS Android 16 offline clean install and main menu'
tap_text "Continue adventure"
sleep 18
adb shell pidof "$package"
adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | grep "$package"
adb exec-out screencap -p > diagnostics/gameplay.png
adb shell input keyevent KEYCODE_HOME
sleep 2
adb shell am start -W -n "$package/.MainActivity" | tee diagnostics/resume.txt
grep -i 'Status: ok' diagnostics/resume.txt
adb shell pidof "$package"
sleep 5
adb shell am force-stop "$package"
adb shell am start -W -n "$package/.MainActivity" | tee diagnostics/restart.txt
wait_menu
adb logcat -d -v brief > diagnostics/logcat.txt
grep -iE 'AndroidRuntime|chromium|NightFall|Uncaught|FATAL EXCEPTION|WebViewFactory|Content error' diagnostics/logcat.txt | tail -100 || true
if grep -q "Process: $package," diagnostics/logcat.txt; then exit 1; fi
if grep -E 'Uncaught (TypeError|ReferenceError|SyntaxError|RangeError)' diagnostics/logcat.txt; then exit 1; fi
echo 'PASS Android 16 offline background/resume, process restart and menu recovery; no matching fatal runtime logs'
