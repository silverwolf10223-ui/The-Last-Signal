# The Last Signal Android Edition 2.3 — first-time profile and cinematic main menu

- On first open, a full-screen welcome panel asks for an exact age (1–100) and character gender. It cannot be skipped without entering a valid age. Previously saved age ranges cannot be converted to an exact age, so those players get one new setup prompt.
- Preference selections (genres, casting, story and picture filters) are stored on this device. Reopen via **Preferences** on the home menu or **Settings → Edit initial preferences**. No login is needed; preferences are not synced between devices.
- The adult-themes option is not displayed for a self-reported age below 18 and automatically switches off if age is later lowered. This is a client-side self-report gate, not identity/age verification. AI provider policies still apply, and this setting does not enable unrestricted explicit content.
- Home menu: clean cinematic layout with neon cyan/violet accents and locally bundled anime duo background. Story gameplay scene images are unchanged.
- New main-menu art resides in `art/menu-duo.webp`. Android Gradle and GitHub workflow have been updated to bundle it.
- Existing saves, 100-story library, offline AI options and AI voice features were retained.
- APK compilation has not been independently verified. Build via the existing GitHub Actions workflow; no need to download the AI model to try the menus.
