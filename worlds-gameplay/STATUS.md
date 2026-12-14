# Development work — no APK publication
Target: all 290 user-selected requirements. Starting point: published v0.13.
This branch is isolated from worlds-offline-build and main. Tests only; no release or APK.
First increment: combat logic and touch controls: light/heavy attacks, directional checks, stamina, LOS, weapon durability, timed frontal guard/parry, reload with genre-specific ammunition, attack staggering, bounded companion assistance, saved ammunition and counters. Existing rendering/animations retained; no claim of final combat balance or weapon-specific animations.
Integration: apply worlds-gameplay/apply.py after assembling v0.13 game content for next development build; run tests again with exact final content and assets.
Outstanding: all remaining selected mechanics, comprehensive character creator, dialogue, authored campaigns, world content, simulation, graphics, device testing and integration. No completed count until acceptance evidence exists.