THE LAST SIGNAL — VERSION 2.0 FOUNDATION

What is active now:
- Home menu: Create Story, Select Story, My Stories, story preferences, Settings.
- My Stories has multiple independent save slots per world, resume, copy, rename, delete.
- Legacy lastSignalSaveV2 saves migrate once; original keys are NOT deleted.
- Export / Import JSON backups from My Stories. Backups include custom story data.
- Each new playthrough has genre-adaptive inventory, usable/equippable items, and story discoveries.
- Game Menu: Inventory, Character (basic levels), Journal.
- World Map, Relationships, Home/Base, Timeline are intentionally labeled preview-only in this release.
- Existing Create Story / AI continue / Image generation / voices / Admin Logs preserved.
- PWA: manifest, icons, service worker. After deployment to HTTPS, install from Chrome menu (Install app / Add to Home screen). This is an installable app shell, NOT an APK or Play Store listing.
- Local saves depend on the browser/app storage. Export backups! App and browser storage may be separate after installation.
- No account sync or server database yet. Offline: cached game shell may load, but story/image/voice AI needs an online server.
- API image and narration calls cost money; Android app install itself can be free.

Termux local test (new folder, keep old version):
cd ~
mkdir -p last-signal-v2-test
cd last-signal-v2-test
unzip -o ~/storage/downloads/The-Last-Signal-v2-foundation.zip
cd The-Last-Signal-main
npm install
npm start
Open http://localhost:3000

If you see KEY MISSING, configure OPENAI_API_KEY in your current Termux session before npm start. Never paste a key into Admin Logs, screenshots or chats.

To get an installable Android app: deploy this update to Render HTTPS, open the HTTPS game in Chrome, choose Install app or Add to Home screen. A packaged APK can come later via PWABuilder.
