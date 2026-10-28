# NightFall — separate Android application

**Project status:** Naming and package separation completed in source. This is **not** a finished APK or a completed offline-neural-voice release.

- New release application ID: `com.nightfall.story`; debug preview ID: `com.nightfall.story.dev`.
- Release app label: **NightFall**; launch, setup, menus, web manifest and development tools have been rebranded.
- The **The Last Signal** interactive story retains its original story ID (`signal`) and saved-world references. Renaming story IDs would break existing saves.
- Native Java/Kotlin package and JNI symbol names intentionally remain `com.lastsignal.story`. `applicationId` controls whether Android treats it as a separate app; rewriting native namespaces is unrelated to the user-visible name and could break local inference.
- Android app data is isolated from The Last Signal DEV. Before removing the old app, open My Stories and **Export backup**, then use My Stories > **Import backup** in NightFall. Never uninstall the old app until imported saves have been verified.

## Before shipping the one consolidated NightFall APK

- Finish and test offline, character-matched male/female neural voices and emotion controls. The existing Android system TTS is not a substitute.
- Audit and complete unfinished story generation, artwork fallback, RPG, admin/editor, and local offline-AI requirements.
- Run all JavaScript regression checks, build a signed release APK with Android SDK, and perform a physical Android install/startup/backup-import test. These device checks are currently unverified.
- A final signing key must be retained for any unavoidable future native maintenance. In-app ZIP import can update permitted web files, but cannot safely replace native Android code or voice models.
- Set up a NightFall-specific update-host configuration before publishing releases. The source still uses the legacy Render content host as its default endpoint.

No user install action is required from this source checkpoint.
