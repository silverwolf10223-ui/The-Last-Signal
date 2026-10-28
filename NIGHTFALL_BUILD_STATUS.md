# NightFall — separate Android application

**Project status:** Naming, separate Android identity and full archived story catalog recovery completed in source. This is **not** a finished APK or a completed offline-neural-voice release.

- New release application ID: `com.nightfall.story`; debug preview ID: `com.nightfall.story.dev`.
- Release app label: **NightFall**; launch, setup, menus, web manifest and development tools have been rebranded.
- The **The Last Signal** interactive story retains its original story ID (`signal`) and saved-world references. Renaming story IDs would break existing saves.
- Native Java/Kotlin package and JNI symbol names intentionally remain `com.lastsignal.story`. `applicationId` controls whether Android treats it as a separate app; rewriting native namespaces is unrelated to the user-visible name and could break local inference.
- Android app data is isolated from The Last Signal DEV. Before removing the old app, open My Stories and **Export backup**, then use My Stories > **Import backup** in NightFall. Never uninstall the old app until imported saves have been verified.

## Restored offline content and checks

- Recovered the eight original archive parts from the existing project, without overwriting the newer v6.4 changes.
- Restored 235 art/story ZIPs, 705 original offline scene-image files, 241 archived covers, and an additional newer cover.
- Restored the full playable story catalog: **100 shared + 67 under-18 + 68 adult = 235 stories**. Newer story variants keep their original IDs and take precedence over archived duplicates.
- Added 215 individually stored offline story files under `content/story-data/`; they load only when selected, so startup does not parse all archived chapters.
- Validated 6,903 story scenes and 28,576 choice destinations, with **0 missing scene destinations** in the complete catalog.
- All 18 available automated tests pass; one browser test is skipped because the test browser is not installed here. A phone/device verification is still required.

## Before shipping the one consolidated NightFall APK

- Finish and test offline, character-matched male/female neural voices and emotion controls. The existing Android system TTS is not a substitute.
- Audit and complete unfinished story generation, artwork fallback, RPG, admin/editor, and local offline-AI requirements. The 705 shared scene images do **not** guarantee distinct custom artwork for all 6,903 scenes.
- Run all JavaScript regression checks, build a signed release APK with Android SDK, and perform a physical Android install/startup/backup-import test. These device checks are currently unverified.
- A final signing key must be retained for any unavoidable future native maintenance. In-app ZIP import can update permitted web files, but cannot safely replace native Android code or voice models.
- Set up a NightFall-specific update-host configuration before publishing releases. The source still uses the legacy Render content host as its default endpoint.

No user install action is required from this source checkpoint.
