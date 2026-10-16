# The Last Signal · v2.9 Conversation Generator

New **built-in** generator accessible from the main home menu, from gameplay's character conversation panel, the game drawer, and from Settings. It is part of the same app: no separate web service login or model purchase.

## What it does

- Choose Luna (sci-fi), Mika (romance), Kael (fantasy), Rin (mystery), or create an original character with name, genre, relationship, personality, and setting.
- Send messages and receive **real generated dialogue**, not prewritten chat examples. AI can suggest contextual replies.
- Switch to **Current Story Character** while playing a story to feed current scene, established events, and inventory to the generator. This standalone chat does not rewrite canonical story state.
- Saves threads in local storage on that device. Clear or export them as TXT.
- Uses OpenAI only on the existing Render server (`/api/conversation-generator`), keeping API secrets on Render. On Android, if offline AI is selected and installed, it runs locally via the existing native bridge.
- If the offline model is not ready, the UI gives a clear explanation instead of inventing a response. The original in-story `Talk to a character` button remains functional.

## Publish using your Android phone

1. Upload/extract this entire source into your existing GitHub `the-last-signal` repository and commit it, retaining your signing secrets and Render service configuration. You can do this in your phone's browser using GitHub's web editor or the existing installer workflow from v2.8.
2. Render redeploys your site, including the new API endpoint. No OpenAI key is included here. The server needs your existing `OPENAI_API_KEY` environment variable and a correctly configured account.
3. Website visitors can open Conversation Generator immediately from the home menu. To include it in your installed Android APK, build a signed v2.9.0 update with your existing GitHub workflow. Website changes do not automatically replace APK-bundled HTML.
4. Test: choose Luna, send a message, then inspect Render logs if you see an error. On Android, choose the online AI setting or finish the automatic offline-model setup.

## Notes

The UI showcase pictures are **concept illustrations**; final in-app layout depends on Android screen size. Fixed story cover and scene art remains bundled from v2.8. Generated conversations require either online AI availability or a working local model.
