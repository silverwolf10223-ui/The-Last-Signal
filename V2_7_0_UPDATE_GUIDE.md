# The Last Signal v2.7.0 — Scenery and built-in conversation

The theme and story choices remain from v2.6.1.

- Settings > AI & images > Story scenery backgrounds: choose Live bundled (default), Still bundled, or Online AI-generated scenes.
- Select an automatic mood/location or a particular bundled theme and view. Live pictures are gently animated **still illustrations**, not offline AI-generated videos. They never use image API credits.
- In Story Mode, tap **☷ Talk**. Conversations use the installed on-device Qwen GGUF model when Online AI is OFF. The model is **not shipped inside the APK**: install it once using Settings > Download / Import model (~398 MB). Until installed, responses fall back to scripts and are labeled.
- The Update Center in this Android app checks `https://the-last-signal-1.onrender.com/api/app-update` by default. Future in-app APK updates require a published **signed** APK built with the same application ID and signing key as the installed app. It cannot silently hot-patch Android assets or replace native code.
- Build workflow `publish-v27-update.yml` can install the root ZIP, compile a release-signed APK, publish `/releases/<version>.apk` + a SHA-256 manifest, and push the files for Render to serve. GitHub Actions secrets for release signing must be configured: TLS_KEYSTORE_B64, TLS_RELEASE_STORE_PASSWORD, TLS_RELEASE_KEY_ALIAS, TLS_RELEASE_KEY_PASSWORD. Without these, publication is intentionally blocked.
- This ZIP contains Android **source**, not a compiled APK. Do not uninstall an existing app before exporting story backups. Signatures must match for update-in-place.
