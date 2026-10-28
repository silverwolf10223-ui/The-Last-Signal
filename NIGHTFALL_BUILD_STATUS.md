# NightFall v6.6.0 experimental offline-image beta — signed APK built

The current candidate introduces a CPU-only SDXS 512 image model and Java/JNI bridge. It is designed to generate one picture at a time, keep the prior bundled picture visible during generation, cache finished images in IndexedDB, and allow individual covers to be regenerated offline. Custom Create Story choices also request new locally generated scenes and preserve their IDs across save/resume. The source tests and Android release build passed, including the ARM64 image runtime; these functions are **not verified on a physical Moto G Play (2026)** and may be too slow or memory-constrained. The previously signed 6.5.2 APK remains the known fallback until real-device testing succeeds. The original `main` branch is preserved.

The SDXS GGUF comes from `concedo/sdxs-512-tinySDdistilled-GGUF` at a pinned revision, with OpenRAIL++ model-license terms; `stable-diffusion.cpp` is pinned separately. The beta is not a public production release. Device testing is required for startup, memory, heat, storage, scene generation, cover generation, and save/resume.

- [Signed NightFall v6.6.0 experimental APK (artifact 12849703820)](https://github.com/silverwolf10223-ui/The-Last-Signal/actions/runs/40763767952/artifacts/12849703820). GitHub stores the approximately 1.13 GB artifact as a ZIP containing the APK; download, extract, and install on Android. If access is denied, sign in to the private repository's GitHub account.
- [Successful Android build run](https://github.com/silverwolf10223-ui/The-Last-Signal/actions/runs/40763767952) for commit `bb2815b04c31d0f14a101c5e695a79eaf8da52e1`: portable source tests passed, native SDXS engine compiled and bundled, Gradle `:app:assembleRelease` succeeded using the existing release signing key, and APK upload succeeded.
- The first image beta run failed only because the workflow referenced the wrong native-library output directory; the corrected workflow rebuilt successfully and caches the compiled image runtime for future builds.

---

# NightFall — separate Android application

**Project status (2026-10-28):** NightFall 6.5.2 was successfully assembled as a **signed release APK**, with the offline AI and eight embedded neural dialogue voices. **Physical Android startup, voice playback, and save-import testing are not yet verified.**

- [Download signed NightFall v6.5.2 GitHub artifact](https://github.com/silverwolf10223-ui/The-Last-Signal/actions/runs/40752759474/artifacts/12845855147). Download the artifact ZIP and extract the APK inside from Android Files.
- [Successful GitHub Actions build](https://github.com/silverwolf10223-ui/The-Last-Signal/actions/runs/40752759474) used the existing signing secrets, compiled Kotlin and Java, and built ARM64 native inference.
- GitHub source and build workflow are on the **private `nightfall-development` branch**; the original default `main` branch remains unchanged.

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
- All **23 available local source tests pass**; one browser test is skipped because Chromium is unavailable here. The portable tests also passed in GitHub Actions. Phone/device verification is still required.
- Native offline Qwen2.5-0.5B-Instruct Q4_K_M inference compiled successfully; the 397,808,192-byte model is SHA-256 verified and copied from bundled app assets on first run without network access.
- **KittenTTS nano v0.1** is bundled with eight offline voices (four male, four female). Characters retain stable voice IDs, and Settings supports a male/female override for the current speaker. If the engine fails, Android's offline-capable system voice is used as fallback.

## Remaining device and service checks

- Install NightFall on a real Android device, verify first-run load, play male/female dialogue, confirm local conversation generation, test a story branch, back out/resume, and import an old backup before deleting any previous app. Android hardware/device checks remain unverified.
- The 705 shared scene images do **not** guarantee distinct custom artwork for all 6,903 scenes. Premium newly generated anime images require an online gateway and image-budget credentials, so that separately hosted service cannot truthfully be called complete/offline.
- Full user-experience acceptance testing of every RPG, editor, admin, local ZIP import, and optional online mode is not yet done. The successful build and automated source tests cover the release pipeline, catalog, controls wiring, and major previous regressions, not every possible story path.
- A final signing key must be retained for any unavoidable future native maintenance. In-app ZIP import can update permitted web files, but cannot safely replace native Android code or voice models.
- Set up a NightFall-specific update-host configuration before publishing releases. The source still uses the legacy Render content host as its default endpoint.

**Do not uninstall The Last Signal DEV:** NightFall's Android application ID is separate, so app-local saves need export/import to migrate.
