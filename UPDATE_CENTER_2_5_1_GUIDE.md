# The Last Signal v2.5.1 — Built-in Update Center

This is Android **source code**, not a finished APK. The code has been inspected and the JavaScript/YAML syntax checked, but **Android APK compilation and installation have not been tested in this environment**.

## What was added

- Update Center via the floating **Admin Studio → Update Center**, accessible from every game screen.
- **Settings → App updates → Open Update Center**.
- Optional check for updates when the app opens.
- Update feed fetched over HTTPS; Android checks package ID and version code.
- APK downloaded **inside the Android app** through DownloadManager.
- APK SHA-256 checked before the Android package installer opens.
- Android asks the user for install permission/approval. Silent installation isn't supported.
- A stable release-signing option for long-term in-place updates.

## A. Build this version from GitHub on your Android phone

1. Keep your current app and back up saved stories using **My Stories → Export backup** first.
2. Upload the file `The-Last-Signal-Android-v2.5.1-Update-Center-source.zip` to the **root** of the `android-apk-test` GitHub branch. Do **not** extract it in GitHub.
3. Upload the separate `build-last-signal-update-center.yml` file into `.github/workflows/` on that same branch, giving it the same filename. GitHub's browser may not permit creating/editing a duplicate file. If one already exists, navigate to that exact file and edit it, or choose another distinct workflow filename.
4. Open **Actions → Build Last Signal 2.5.1 APK - Update Center → Run workflow**, using the `android-apk-test` branch.
5. On success, open the run and download its APK **artifact**. Extract the outer GitHub artifact ZIP to get the APK.
6. Install the APK on your phone. If Android refuses to update the currently installed app because its signing key differs, **do not uninstall before backing up your stories**. An initial migration to a permanently signed build may require uninstalling the old build.

## B. Release signing — REQUIRED for reliable future in-place updates

Every version intended to replace the installed APK must have exactly the same Android `applicationId` (`com.lastsignal.story`) and be signed with the **same permanent keystore/key**. The new workflow builds a debug APK if signing secrets are absent; each GitHub runner may generate a different debug signing key, so those builds are for testing, not reliable updates.

For permanent signing, create **one private Android upload/release keystore on your own trusted device** (do not put its contents in the app or commit it to the repository). Back it up securely. Configure GitHub Actions secrets for the repository:

- `TLS_KEYSTORE_B64` — base64 of the binary `.jks` keystore.
- `TLS_RELEASE_STORE_PASSWORD` — the keystore password.
- `TLS_RELEASE_KEY_ALIAS` — alias used when creating the key.
- `TLS_RELEASE_KEY_PASSWORD` — private key password.

Once all four secrets exist, the workflow produces a **signed release APK**, and you must use that **same key for every later version**. You may need one final install/migration to this signed release, depending on how your existing installed v2.5 APK was signed. Never publish the keystore file or passwords.

## C. Point Update Center at your Render app

This source ZIP contains an updated `server.mjs`. Deploy that server file to your existing Render website; do not paste secret keys into the Android app. After you **build and publish a newer signed APK**, set these environment variables in Render:

- `TLS_UPDATE_APK_URL`: public HTTPS **direct APK** download URL (e.g. an APK served by your Render site, not a GitHub artifact page or private GitHub link).
- `TLS_UPDATE_APK_SHA256`: lowercase SHA-256 of the exact APK bytes.
- `TLS_UPDATE_VERSION_CODE`: Android integer code larger than the currently installed APK. v2.5.1 uses `9`, so the next version should use `10` or higher.
- `TLS_UPDATE_VERSION_NAME`: a version string like `2.5.2`.
- `TLS_UPDATE_NOTES`: optional description shown in Update Center.

In the app, open **Admin Studio → Update Center**, set:

`https://YOUR-RENDER-DOMAIN.onrender.com/api/app-update`

Tap **Check for updates**, and optionally enable automatic checks. Update Center is not an APK file host: the signed APK must be uploaded/published separately and accessible via a direct public HTTPS URL. A private GitHub repository's Actions artifacts are not direct public download URLs.

## D. What future updates feel like

When a newer signed APK has been published: open the game → Update Center automatically checks (if enabled) → **Download update** → integrity verification → **Install update** → approve Android's installer. No manual GitHub ZIP download is required. Android still downloads the new APK internally because native application code cannot be safely replaced without installing it.

Bundled story code/HTML still requires an APK build unless a separate server-driven asset update mechanism is developed. Admin Studio local edits and saved stories are stored locally and normally persist across compatible in-place APK updates. Export backups first.
