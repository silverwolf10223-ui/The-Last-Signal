# The Last Signal — v2.6.1 WebView API Route Repair

This package is based on the original **v2.6.0 Cinematic Worlds** Android source and keeps its home screen, Admin Hub, code/style editor, image studio, covers, story library, and native WebView setup.

**Confirmed source bug:** `index.html` in v2.6.0 directed packaged Android requests to `https://the-last-signal-2.onrender.com`, while the active server checked by the user was `https://the-last-signal-1.onrender.com`.

Changes:
- WebView AI calls go to `https://the-last-signal-1.onrender.com`.
- On the normal browser website, AI calls stay same-origin `/api/...`.
- Backend accepts CORS from only the app's expected `https://appassets.androidplatform.net` origin; the API key remains server-side.
- Backend includes `/api/image-status` (configuration indicator; not a successful AI-provider test).
- WebView diagnostic report shows the target API address.
- Version code bumped to 11, version name to 2.6.1 for APK upgrade (existing signing key still REQUIRED to update without uninstalling).

**Important:** API billing/model access, credentials, Render service state, and live AI-generation calls are NOT verified by this source update. The website and APK require separate deployment. Do not uninstall the existing APK before backing up local saves.

## Phone-only Android upgrade
1. In the GitHub repository used by your Android APK workflow (often `android-apk-test`), upload the `The-Last-Signal-Android-v2.6.1-API-Repair-source.zip` file to the root, alongside previous version ZIPs. Do not extract it if your workflow selects newest version ZIPs.
2. Use GitHub **Actions → The Last Signal - Automatic APK Build → Run workflow** on the branch configured for Android. Check the logs and download the signed release APK from the workflow artifact.
3. **Back up saves first** using `My Stories → Export backup`. Only install over existing APK if signed with the SAME signing key; otherwise Android will reject the upgrade. Never uninstall first just to bypass a signature mismatch.
4. Open the app, switch Settings to Online AI if it isn't already enabled, and try the Admin API test.

## Matching Render website / backend
The separate `The-Last-Signal-Render-v2.6.1-Matching-App-site.zip` contains the SAME UI source as this Android build and the matching Node API server. Deploy the extracted web files (including `index.html`, `server.mjs`, `package.json`, JS/CSS and artwork directories) to the GitHub repo **connected to** `the-last-signal-1.onrender.com`. A bare ZIP uploaded to GitHub will NOT be served by Render automatically. Configure the Render build/start commands normally for Node, such as `npm install` and `npm start`, and ensure the Render Environment has a valid `OPENAI_API_KEY`.

If `api/image-status` says `imageApiConfigured: true` but generation still fails, inspect the HTTP result/Render logs: missing funds, model access, invalid key and other API errors can all occur even when the variable exists.
