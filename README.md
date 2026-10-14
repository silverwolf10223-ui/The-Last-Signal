# The Last Signal — Complete Update

## Files
- `index.html` — updated game interface with the 100-story selection interface.
- `server.mjs` — fixed root/static serving and optional AI initialization.
- `package.json` — Node/Express/OpenAI app configuration.
- `.env.example` — example environment variable setup.

## Deploy to Render
1. Put all four files in the same top-level folder of the GitHub repository.
2. Ensure the file names are exactly `index.html`, `server.mjs`, and `package.json` (not `index (1).html` or nested in another folder).
3. Render start command: `npm start` (or `node server.mjs`).
4. In Render → Environment, add `OPENAI_API_KEY` with your own OpenAI API key to enable AI features. Do not put the key in GitHub or this ZIP.
5. Commit the files to the connected GitHub branch and wait for Render to finish deploying.

If the AI key is not configured, the home page should still load; AI-powered features will show a configuration error until the key is added.
