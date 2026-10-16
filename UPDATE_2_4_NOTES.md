# The Last Signal Android 2.4 — expanded story libraries

## Story access

- **100 shared stories** continue to appear for everyone.
- **67 additional superhero stories** appear for self-reported ages 1–17.
- **68 additional mature stories** appear at age 18+ only when the player activates Adult story themes in Settings.
- Players aged 18+ who keep that option off see the original 100 shared stories.
- The story-category tabs display only collections that are available to the current profile.
- Additional stories do not automatically appear in **My Stories**; only started adventures do.
- First-run age and gender setup remains a separate screen; after setup it is not normally reachable from the home or settings menus. Browser data clearing or reinstalling may reset it.

**Content note:** Mature stories explore adult relationships, darker suspense and violent themes without explicit sexual description or extreme graphic gore. This game does not bypass AI provider safety restrictions. Age is self-reported, not verified.

## Story flow and inventory

- There are **135 added authored adventures**, each with a distinct title, central problem, cast, place, clue, twist, and resolution objective.
- Each added adventure contains 10 scene nodes, three alternative endings, explicit consequence text, and a story-specific item pickup.
- Picking **Pick up the [item]** adds that exact item to the current save; photographing or leaving it does not.
- All additional covers are unique, **fixed bundled SVG illustrations**; displaying them does not use any AI credits. They are stylized vector covers, not high-quality AI-generated anime portraits.
- The original 100 fixed covers and all bundled scene art remain available.
- The save format is unchanged; story progress is saved to the existing v3 slots.

## AI integration

- Offline dialogue, online dialogue, offline AI Continue, and online AI Continue retain their existing controls.
- Generated AI Continue scenes are now stored in **each save slot**, rather than modifying a global story template shared by every player and run.
- The online story endpoint receives the actual list of valid destination scene IDs, recent choices, and audience guidance. Invalid destinations are rejected.
- A parsing problem with special language-model chat tokens was corrected.
- Both AI request flows were tested using **mocked model responses**; they have **not** been proven with a real downloaded GGUF model on Android or the hosted API in this build.
- Bundled story paths and illustration assets work without any AI model download or API credits. Online model calls still cost API usage.

## Validation

The included `STORY_AUDIT_REPORT.md` records a structural audit of all 235 stories: **2,301 scenes and 5,566 choice links**, with zero missing destinations and zero unreachable scene nodes. This does not replace proofreading every literary detail or validating every AI-generated result.

## Packaging

The extra content is separated into `age-story-packs.js`, which is bundled by the Android Gradle build and cached by the web app shell. There are 135 additional SVG story covers under `covers/`. Native APK build still needs running the repository's GitHub Actions workflow.
