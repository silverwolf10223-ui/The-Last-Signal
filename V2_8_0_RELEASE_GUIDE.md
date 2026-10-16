# The Last Signal 2.8.0 — Living Stories & Browser Publisher

## What's actually in this package

- All **235 original story IDs** preserved: 100 shared + 67 under-18 + 68 mature (the latter subject to the existing adult profile gating). No adult story data is moved into younger-audience recommendations.
- Original chapter content retained and extended with new narrative details, location-specific investigation, conversations, and meaningful choices leading to valid scenes. Generated enrichment is a **structured first-pass expansion**, not a professional hand-edited 235-story manuscript. Per-story statistics are in `STORY_EXPANSION_AUDIT.json`.
- Cover artwork rebuilt for all 235 stories as story-title-specific **illustrated SVG motifs**. These are not AI-generated paintings; titles appear on each cover. `content/cover-index.json` contains an accurate cover prompt for each story for the online image tool. Review and improve individual covers in the browser publisher.
- Adult stories use more mature romance, tension, horror and non-sexual injuries/gore, but no explicit sexual descriptions, sexual violence, or images violating the generation service's safety requirements.
- Child stories preserve age-appropriate themes, with longer chapters and additional decisions.
- `Admin Controls` and the story publisher are accessed through the normal **Settings** panel; no always-visible floating admin launcher.
- Simplified UI: less persistent chrome in gameplay, longer text scrolls within the overlay, six or fewer player choices per scene, with extras tucked into the existing Game Menu.
- Online AI Image Studio still exists; cover prompts include story title, premise, genre and visual direction, so generated artwork can be checked and uploaded to the correct story from Chrome.
- Android conversation model: a verified ~400 MB Qwen model is **automatically downloaded when an unmetered connection is detected**, if not already installed and the native inference engine is available. Mobile data requires explicit opt-in. Failed downloads retain partial data for resumption. The model is **not bundled in the APK**; a one-time internet transfer is unavoidable.
- Browser publisher supports story title, synopsis, scene/dialogue/choices, cover-art prompts, cover generation, and image uploads. Publishing saves to GitHub's Contents API via your Render server; a normal Render redeploy propagates the updated content. Android v2.8 fetches the latest content at startup or via Settings > Refresh published stories. Native code and layouts still require a signed APK update.

## Initial website deployment (Android phone only)

1. Back up saves. Do not uninstall the app.
2. Upload `The-Last-Signal-v2.8.0-Story-Studio-source.zip` into the root of `silverwolf10223-ui/The-Last-Signal` on GitHub.
3. Create `.github/workflows/install-v28.yml` with the supplied `Install-The-Last-Signal-v2.8.yml` code. Commit that workflow manually (Actions cannot edit their own workflow with the default token).
4. GitHub > Actions > **Install Last Signal v2.8 (Browser + Optional APK)** > Run workflow > **build_android: false**. The workflow expands the ZIP, checks syntax and content, and commits site assets; Render auto-deploys from `main`.
5. Wait until Render shows Live, then open `https://the-last-signal-1.onrender.com`. The story titles, covers and branches should now reflect v2.8.

## Configure browser publishing (do not put secrets in GitHub source)

In Render > `The-Last-Signal-1` > Environment, add:

- `TLS_ADMIN_PASSWORD`: a **unique strong** 16+ character password, not your GitHub password or OpenAI key.
- `TLS_GITHUB_TOKEN`: a fine-grained GitHub personal access token restricted to `silverwolf10223-ui/The-Last-Signal` with repository **Contents: Read and write** permissions. Store only in Render Environment. Never put token in website code, screenshot, or GitHub repo files.
- `TLS_GITHUB_REPO`: `silverwolf10223-ui/The-Last-Signal` (optional if still the same repository).

Render redeploys after changing environment variables. Open `https://the-last-signal-1.onrender.com/admin-content.html`, enter the configured admin password, edit one story, optionally generate a cover (uses OpenAI image credits), and click Publish. Wait for Render to become Live again. Existing v2.8 Android installations can then open Settings > Refresh published stories to receive content.

Admin local PIN is *not* a sufficient security barrier for remote publishing; the Render password is separate. Do not share passwords, API keys, or tokens in chat.

## Update the Android APK in place

- The same workflow can optionally build and publish a **signed** v2.8 APK using `build_android: true`. Set GitHub Actions secrets `TLS_KEYSTORE_B64`, `TLS_RELEASE_STORE_PASSWORD`, `TLS_RELEASE_KEY_ALIAS`, `TLS_RELEASE_KEY_PASSWORD` using the *same signing credentials as the APK on your phone*.
- The native build requires Android NDK 27, JDK 17, and the llama.cpp native library, which the workflow downloads. It may need version compatibility work; this package has not been compiled in this environment.
- The workflow places the signed APK under `releases/` and writes `releases/latest.json`, which Render exposes at `/api/app-update`. In the existing app, use Settings > Update Center > Check for updates, then approve installation. Do not uninstall a previous app first, as uninstall can erase saves.
- **If the current APK used a different signature, Android will refuse an in-place update.** There is no safe browser-only bypass of the Android signing requirement. Export saves and recover the previous signing key if possible.

## Limits

- Browser updates change game content and covers, not the Java/Android binary, local model implementation, or bundled fallback assets already installed.
- The public client-side age profile is not an identity/age verification system.
- Generated online covers and scenery use API credits; embedded SVG covers and live illustration presets work without image credits.
- Browser publishing requires the server's GitHub token and password to be configured; otherwise the editor can preview but cannot commit changes.
- No success of APK compilation, model transfer, deployed AI images, or GitHub publication is claimed before actual on-device testing.
