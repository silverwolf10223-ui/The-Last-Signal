# The Last Signal v2.6.0 — Cinematic Worlds (development preview)

This update is based on the last v2.5.1 source ZIP with the MainActivity import fix and permanent-signing-capable Gradle configuration. Android versionName 2.6.0 / versionCode 10.

## Implemented in this source

- Cinematic, mobile-first home tiles and illustrated backgrounds for secondary menus.
- Home-screen **Check for Updates**. The URL and automatic-check switches are in Admin Hub > Admin Controls > App updates (requires the existing local admin PIN). Public Update Center hides these developer controls.
- Image Studio: art style and camera shot selection, written prompts, offline bundled illustration composition, optional online image-generation endpoint, adult-profile-only nonsexual mature preference, character consistency prompt hint, persistent artwork gallery in IndexedDB.
- Character Conversation mode: choose an active story character, maintain a message thread, send scene context to the existing online or offline **text** AI, and record conversational memories.
- Basic character creation form with age, personality, appearance and voice traits; local custom characters appear in chat/profile menus.
- Scene-based fallback labels for generic choices (preserves all authored destinations); strengthened server prompt for grounded story decisions.
- Trust, loyalty, suspicion and simple attraction metrics tracked from relevant choices; saved per story. Character memory and relationship panels.
- Branching Timeline, World Map, Lorebook and Story Director panels. Existing story inventory, saves, voice and log system remain.
- Story Director art-direction presets, shortcut links from the immersive game screen, and improved visual prompts.
- Admin Studio theme/CSS/code and scene editing remain available with update controls added behind the admin PIN.

## Not yet implemented / limitations

- A **true on-device AI image diffusion model is NOT included**. Offline illustration mode recomposes bundled images only. Fully offline neural image generation requires choosing, licensing, packaging and benchmarking a mobile-compatible model and a native inference runtime; it cannot be added via JavaScript alone. Do not advertise offline compositions as AI creations.
- Online AI image generation works only after publishing the updated server.mjs to your Render service, enabling a supported image API and configuring OPENAI_API_KEY. It can fail due to provider permissions, policy, billing or network access.
- Character image identity locking is guidance in text prompts, not a guaranteed face reference / image-to-image lock.
- Custom-created character profiles are saved locally and selectable in chats, but insertion into every existing story's narrative is not automatic.
- The relationship and memory system is a basic heuristic, not a complete model-driven reputation engine.
- The World Map shows available story scene locations; it doesn't fabricate new travel branches. Sandbox/Romance mode launches existing story tools/filters instead of a fully independent AI world simulation.
- APK in-app downloading still needs an HTTPS update feed with a signed APK, SHA-256 checksum, incrementing versionCode and published access. The same Android signing certificate must be used on future releases. Your private GitHub Action artifact is NOT directly usable as a public APK download URL.
- The age system is self-reported and not independently verified. Mature image settings remain limited to nonsexual adult-only content and provider rules.
- New functionality has passed syntax and ZIP integrity checks but has NOT been compiled or device-tested as an Android APK.

## Android build

1. Upload `The-Last-Signal-Android-v2.6.0-Cinematic-Worlds-source.zip` to the root of `android-apk-test`.
2. The installed permanent GitHub workflow should select this ZIP automatically because it selects the newest `The-Last-Signal-Android-v*.zip` by version.
3. Verify the workflow runs **assembleRelease** with the permanent signing secrets already registered.
4. Download the signed APK artifact, test core story choices and the new game menus, and confirm Android installs it.
5. Deploy the accompanying updated `server.mjs` and new web assets to your Render-connected branch if you want online image generation. Render deployment does not automatically install APK resources.
6. Configure the update feed via Admin Controls > App updates. Check for Updates now lives on the HOME screen.

## Rendering checks and known dependencies

JavaScript sources and inline scripts pass `node --check`. This is not an Android compilation test. Native Android still depends on Java 17, Android API 35, NDK 27.2, CMake 3.22.1, Gradle 8.9 and llama.cpp clone performed by the GitHub workflow.
