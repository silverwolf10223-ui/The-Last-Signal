# The Last Signal — Expanded Story Edition

## What's new
- Immersive mobile visual-novel mode: character dialogue, stats, narrative, and branching choices overlay the scene artwork. A compact Talk panel opens on demand.
- AI scene-art requests now include the exact scene beat, mood, setting, dialogue, and a direction to vary composition; images are generated in portrait format for phones.
- Twelve selectable anime story worlds, including supernatural school mystery, spirit-train fantasy, glass-kingdom adventure, deep-sea sci-fi, cyberpunk music drama, and mythic forest fantasy.
- A “Create your own anime story” builder. With the backend connected, it generates a custom branching story; generated worlds are saved in browser storage on that device.
- OpenAI text-to-speech endpoint (`/api/voice`) with selectable AI voices, expressive delivery instructions, and browser speech fallback.
- Each world has its own characters, story beats, branches, clue tracking, story text, and choices.
- Mobile-first UI, character dialogue, inventory/history, browser text-to-speech, and optional browser speech recognition.
- Optional OpenAI-powered story continuation endpoint.

## Play
Open `index.html` in a modern browser. Built-in branching stories work without an API key. For microphone recognition, browser support and permission are required.

## Enable AI story, scene art, and AI voices
Requires Node.js 20+ and an OpenAI API key with API access and billing enabled. The same backend powers AI story generation, custom-story creation, AI voice narration, and scene art. The voice endpoint uses `gpt-4o-mini-tts` by default; the story endpoint uses `gpt-5`; the image endpoint uses `gpt-image-1`. Model access and billing vary by account. AI artwork only works when the project is served through this backend; opening `index.html` directly from Downloads uses bundled fallback art. Generated images may incur API charges.

```bash
npm install
# macOS/Linux
export OPENAI_API_KEY="your-api-key"
# Windows PowerShell
# $env:OPENAI_API_KEY="your-api-key"
npm start
```

Visit http://localhost:3000. Never place your standard API key in the client-side app. To use it on a phone, deploy the project and backend to a hosting provider that supports Node.js, then open the hosted URL; do not expose the API key in the browser.

## Important limitations
The project files include the AI voice and custom-story integrations, but they are not live until you host the Node.js server and add your own API key as a server environment variable. Never put your API key into the HTML or send it in a chat. AI-generated speech is clearly disclosed in the game. AI narration and generated images can incur API charges. The visuals are still images, not live animated video; true video generation requires a separate video service. For a store-ready Android/iOS app, package the web UI with Capacitor or rebuild the UI in React Native/Expo, and host the API securely.
