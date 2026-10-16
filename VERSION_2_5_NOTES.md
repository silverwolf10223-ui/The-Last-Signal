# The Last Signal 2.5 — Admin Studio + Resumable Offline AI

## What's changed

- NEW: floating ⚙ Admin Hub on every screen, including immersive gameplay and onboarding.
- NEW: landing panel offers **Log screen** or **Admin Controls**.
- NEW: Admin Controls uses a local 6–12 digit PIN and has Theme, CSS, JavaScript, Story scene JSON, one-time setup preview, and JSON export/import/reset tabs.
- NEW: temporary preview of first-time preferences that doesn't change the saved player profile, age, or gender. Normal onboarding remains one-time only.
- NEW: edits saved as local overrides; bundled Android assets are never overwritten. JavaScript auto-run is OFF by default and guarded after a bad restart.
- NEW: download AI model with resume support and retries. Partially downloaded bytes remain for the next attempt.
- NEW: direct link to the exact, revision-pinned 398 MB model for downloading with Chrome, plus an Android native Import Model button.
- SECURITY: model is always checked against the pinned SHA-256 before becoming usable. A partial or unverified model is never treated as ready.

## Using the faster model download

In Settings > AI & Images, either tap **Download / resume offline AI** or **Download model through Chrome instead**.
Chrome option: after the 398 MB GGUF downloads, return to Settings, tap **Import model downloaded in Chrome**, and select the downloaded `.gguf` in Android Files. Import validates file size and SHA-256 and stores a private model copy. Ensure you have at least 850 MB free if importing, because the downloaded copy and imported app copy coexist temporarily.

**This does not bypass your connection or the hosting provider's throughput limit.** Chrome may work better on your particular device/network. Resuming avoids starting over after interruptions. Generating text with the installed model uses no OpenAI credits.

## Using Admin Controls

Tap the floating ⚙ button from any screen. Choose **Log screen** or **Admin Controls**. First opening Admin Controls requires creating a local PIN. The logs are passive and continue collecting while their panel is closed.

The developer editor can change CSS, browser JavaScript, story scene JSON, and basic theme colors on this installed app. Native Android Java/C++ code, manifests, and files bundled inside the APK cannot be changed through this editor; rebuilding an APK is required for those changes. Local edits do not update other users' devices.

Export backups before major changes. Custom JS is risky: only run code you trust, and leave auto-run disabled until you have tested it. A PIN on a local WebView editor is accidental-use protection, not a secure permission system for multiple untrusted users.

## Build and limitations

Use the companion GitHub workflow file on the `android-apk-test` branch to build a new APK. Existing save and preference keys are unchanged. All web JavaScript passed syntax checks; hub, PIN, CSS, temporary setup preview, and Logs return flow passed headless browser tests. Android's native download, import, and AI generation require a fresh APK installed and tested on your phone; this package is Android source, not a compiled APK.
