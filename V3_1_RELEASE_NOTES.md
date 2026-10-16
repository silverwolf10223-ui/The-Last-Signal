# The Last Signal v3.1 — Browser Web Updates Foundation

## What is actually implemented in this update

- Includes the v3.0 first-wave home shortcuts, story library controls, favorites, local choice history, achievement counters, appearance preferences, fixed bundled scene-art selection, and v2.9 built-in Conversation Generator.
- Adds #47 character-initiated **in-game** messages, an opt-in character inbox, and daily / six-hour / weekly frequency settings. Current starter messages are preauthored, not proactive GPT-generated text; no OS push notifications work while the app is closed.
- Adds a secured web ZIP upload panel to the existing **Browser Story & Cover Studio**. It allows site HTML, root-level JS/CSS, and strictly allowlisted `covers/live`, `art/live`, and `scene-art/live` image paths, up to 12 MB compressed.
- Adds a GitHub Git Data API uploader committing allowed web files atomically. Publishing requires `TLS_ADMIN_PASSWORD` and `TLS_GITHUB_TOKEN` (fine-grained repo Contents read/write) configured **only** on Render.
- Adds an Android web-asset bridge: HTTPS manifest, SHA-256 checks, all-or-nothing activation, and local asset fallback. Users can select **Check & apply web update** from the existing Settings area without uploading another APK for allowed web assets. Android must already have v3.1 or newer installed to use this capability.
- The browser updates **do not** replace native Android Java/C++ code, permissions, native voice or offline AI engines, signing requirements, or the large bundled 12 MB/8 MB story source scripts. Those remain APK-bound. For new UI features, deploy them in new small versioned JS/CSS files and reference them from `index.html`.

## Important unverified parts

- No signed APK was compiled in this environment. Gradle, JDK/NDK and llama.cpp builds require GitHub Actions and correct existing keystore secrets.
- Live Render/GitHub authentication, upload, deployment, API-billing behavior, and Android installation are NOT tested. JavaScript syntax and ZIP path checks are tested locally.
- Not all 77 selected high-level features are implemented; see `SELECTED_77_STATUS.json`. In particular the branching editor, advanced RPG, group AI dialogue, cloud synchronization, and rich cinematic assets are still outstanding.
- New users can use website features as a preview immediately after Render deployment; Android v3.0 and earlier still have bundled UI and cannot receive v3.1 screen code OTA.

## Publish from an Android phone, without deleting the app

1. Export your saved stories/backups. **Never uninstall** a working app just to upgrade.
2. Upload `The-Last-Signal-v3.1.0-Web-Updates-source.zip` to the repository root of `silverwolf10223-ui/The-Last-Signal`.
3. In GitHub create `.github/workflows/install-v31.yml` with the separate supplied `Install-The-Last-Signal-v3.1.yml` content (if not already present).
4. In GitHub **Actions → Install Last Signal v3.1 (Browser + Optional Signed APK) → Run workflow**; choose **build_android: false** for website update. Render redeploys `main` after the commit.
5. To update your currently installed Android app, run the same workflow with **build_android: true** ONLY IF you have the same release keystore as that app. The signed APK is published under `releases/`, and the existing native Update Center can check for it.
6. Once v3.1 Android is installed, future browser UI changes can be packed as a small ZIP with files at the root, then opened in Chrome at `https://the-last-signal-1.onrender.com/admin-content.html` → **Upload a web update package**. Use your Render admin publishing password; uploading publishes to GitHub and Render redeploys.
7. In the Android app select **Settings → Check & apply web update**. The app fetches the live manifest from its trusted Render host, checks SHA-256 for every eligible asset, and reloads its UI. Without connectivity, the bundled UI still works.

## Security and limitations

- A web update is executable JavaScript. Only a trusted administrator should have permission to publish it. Keep GitHub and Render credentials secret; treat upload access like permission to deploy your application.
- The downloader is HTTPS / same fixed Render hostname and hash-validated against a server manifest, **not independently cryptographically signed**. A compromised hosting server could still serve a malicious release. Security-sensitive native API changes still use signed APK builds.
- ZIP uploads exclude `.mjs`, `.env`, Gradle, APK, server and GitHub workflow files and reject path traversal. GitHub branch policies may block publishing until correctly configured.
- If signing certificate was lost or originally used a different debug key, an in-place Android upgrade **cannot be promised**. Preserve/export user data before making any installation changes.
- Platform-level push notifications and background-scheduled character chats are not part of this package; the in-game inbox runs only while the app is active.
