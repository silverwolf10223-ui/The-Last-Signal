# The Last Signal 2.4.1 – Adult content preference update

* Adds a separate **Adult nudity preference (18+)** checkbox to Settings. The checkbox is only displayed for an age 18+ profile, and only usable when **Adult story themes** is enabled. Turning Adult story themes off clears this preference.
* Stores the choice with local player preferences (`tls_player_profile_v1`).
* Updates the misleading image filter label, previously `Light — intense atmosphere, no explicit nudity`, to reflect age and provider safeguards.
* Makes the preference available as context to future image generation calls without changing or removing the 235-story library or existing saves.
* An AI setting is **not** an uncensored image generation engine: OpenAI and other providers may reject explicit sexual generation, and the current bundled artwork does not change in response to the toggle. This version does not add a new local nude-image generator.
* The age restriction is based on self-reported local data and should not be treated as robust age verification.

This ZIP is Android source, not a compiled APK. Use the existing phone build guide.
