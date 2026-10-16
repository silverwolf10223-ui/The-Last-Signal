# The Last Signal Android 2.4 — build from an Android phone

**This ZIP contains Android app source, not an APK.** It includes the game, 235 authored stories, permanent covers, and the source for optional offline AI. Native Android compilation and live language-model performance have NOT been verified by this release.

## Test the game without a computer or AI download

Use the separately provided **The-Last-Signal-v2.4-Story-Library-Phone-Test.zip**. Extract and open its HTML file in your phone's browser. It includes all story choices and fixed art, but not the native offline model or paid online generation.

## Build an installable APK with GitHub Actions

Back up saves in **My Stories → Export backup** first. The app's local saves live in separate storage from the website.

From Termux, if you are ready to upload the source to a NEW GitHub branch:

```sh
pkg install git unzip -y
termux-setup-storage
cd ~
git clone https://github.com/silverwolf10223-ui/The-Last-Signal.git tls-android-repo
cd ~/tls-android-repo
git switch -c android-stories-v24
cd ~
mkdir -p tls-v24-import
cd tls-v24-import
unzip -o ~/storage/downloads/The-Last-Signal-Android-v2.4-Expanded-Libraries-source.zip
cp -R The-Last-Signal-main/. ~/tls-android-repo/
cd ~/tls-android-repo
git add .
git commit -m "Android 2.4 story library and AI continuity update"
git push -u origin android-stories-v24
```

Then open GitHub on your Android phone and navigate to **The-Last-Signal → Actions → Build Android APK**. Select `android-stories-v24`, and run the workflow. A successful build creates the `The-Last-Signal-Android-debug-APK` artifact. Extract it and tap `app-debug.apk` to install.

**Avoid pushing to `main` until you are ready:** that branch may trigger your live Render deployment. Existing saves are not intentionally deleted by the changes, but always export a backup before testing.

## AI details

- Built-in stories, artwork and item pickups work **without** AI credits or downloaded language models.
- A truly new **offline AI-generated conversation** requires the optional roughly 400 MB open-weight text-model download and a working ARM64 Android native build. Performance varies by phone.
- When **Online AI** is enabled, live generation calls the Render backend and requires the server to deploy this release's `server.mjs` and have a valid API key/credits.
- On-device voice playback uses Android text-to-speech, with no microphone permission required.
- Online scene pictures are optional and off by default. Native image generation is not included in this build.

The model bridge and online request formats were tested with simulated responses, but **live online API requests and native inference were not verified in this release**. If GitHub Actions reports a build error, preserve the log and send it for troubleshooting.
