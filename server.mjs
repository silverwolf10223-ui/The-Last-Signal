import express from "express";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const indexPath = path.join(__dirname, "index.html");

app.use(express.json({ limit: "48kb" }));
// Serve static files from the directory containing server.mjs, not from
// whichever working directory Render happens to use.
app.use(express.static(__dirname));
app.get("/", (_req, res) => res.sendFile(indexPath));

// Keep the site online even if API billing/key setup is incomplete.
const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
function requireAI(res) {
  if (!client) {
    res.status(503).json({ error: "AI features are not configured yet. Add OPENAI_API_KEY in Render Environment settings." });
    return false;
  }
  return true;
}

app.post("/api/story", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { story, genre, hero, scene, current, history, inventory, power, focus } = req.body;
    const response = await client.responses.create({
      model: process.env.OPENAI_STORY_MODEL || "gpt-4.1-mini",
      instructions: `You write branching scenes for an original anime interactive fiction game. Story: ${story}. Genre: ${genre}. Main character: ${hero}. Maintain continuity and consequences. Return JSON with speaker (short label), line (one short spoken line), narrative (3-5 vivid cinematic sentences), choices (array of 3-4 objects each with label and next). Use only these next scene IDs if possible: start,camera,basement,truth,radio,door,fix,hatch,ending,memory,drone,key,evidence,suspects,call,dragon,court,village,letter,photo,festival,crew,planet,signal. Never claim actual video was generated. Avoid graphic violence.`,
      input: JSON.stringify({ scene, current, recentHistory: (history || []).slice(0, 8), inventory, power, focus }),
      text: { format: { type: "json_object" } }
    });
    res.json(JSON.parse(response.output_text));
  } catch (e) {
    console.error("Story generation error:", e.message);
    res.status(500).json({ error: "Story generation failed. Check the server API key." });
  }
});

app.post("/api/scene-image", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { story, genre, hero, mood, label, title, speaker, line, narrative, scene, beat, visualDirection } = req.body;
    const prompt = `Create one polished cinematic anime illustration for an interactive story game. It must depict this exact moment, not a generic poster. Story world: ${story} (${genre}). Main character: ${hero}. Scene heading: ${title}. Location/time label: ${label}. Character speaking: ${speaker}. Dialogue: ${line}. Scene description: ${narrative}. Scene ID: ${scene}. Story beat number: ${beat}. Mood and visual direction: ${mood}. Additional direction: ${visualDirection || "Create a fresh visual composition that precisely matches this moment."} This image must visibly differ from generic mood art: show the specific location and action described, with a distinct camera angle, character pose, facial expression, weather and lighting appropriate to this beat. Keep the main character design coherent across the story, but change the setting and composition whenever the location or action changes. Compose as a cinematic portrait 2:3 story background optimized for a phone screen, detailed expressive anime characters, strong environmental storytelling, coherent perspective, no text, no captions, no logos, no panels or collage.`;
    const result = await client.images.generate({ model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1", prompt, size: "1024x1536", quality: "medium" });
    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) throw new Error("Image service returned no image data");
    res.json({ image: `data:image/png;base64,${encoded}` });
  } catch (e) {
    console.error("Scene image generation error:", e.message);
    res.status(502).json({ error: "AI scene image generation failed. Check image model access and API billing." });
  }
});

app.post("/api/voice", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { text, voice = "marin", mood = "natural", speed = 1 } = req.body || {};
    if (typeof text !== "string" || !text.trim() || text.length > 4096) return res.status(400).json({ error: "Text must be between 1 and 4096 characters." });
    const allowedVoices = new Set(["alloy", "ash", "ballad", "coral", "echo", "fable", "onyx", "nova", "sage", "shimmer", "verse", "marin", "cedar"]);
    const chosenVoice = allowedVoices.has(voice) ? voice : "marin";
    const chosenSpeed = Math.max(0.75, Math.min(1.2, Number(speed) || 1));
    const instructions = `Speak as an expressive voice actor for an anime visual novel. Emotional direction: ${String(mood).slice(0, 80)}. Use natural conversational rhythm, varied intonation, clear diction, subtle emotion, and pauses where punctuation suggests them. Avoid robotic or exaggerated delivery. This is AI-generated speech.`;
    const audio = await client.audio.speech.create({ model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts", voice: chosenVoice, input: text.trim(), instructions, speed: chosenSpeed, response_format: "mp3" });
    const bytes = Buffer.from(await audio.arrayBuffer());
    res.json({ audio: bytes.toString("base64"), mimeType: "audio/mpeg", voice: chosenVoice });
  } catch (e) {
    console.error("Voice generation error:", e.message);
    res.status(502).json({ error: "AI voice generation failed. Check the server API key and audio API access." });
  }
});

app.post("/api/create-story", async (req, res) => {
  if (!requireAI(res)) return;
  try {
    const { idea, genre = "Anime adventure", hero = "A new protagonist", mood = "cinematic", playerPreferences = {} } = req.body || {};
    if (typeof idea !== "string" || idea.trim().length < 12 || idea.length > 1800) return res.status(400).json({ error: "Describe your story in 12 to 1800 characters." });
    const response = await client.responses.create({
      model: process.env.OPENAI_STORY_MODEL || "gpt-4.1-mini",
      instructions: `Create an original playable anime visual-novel story based on the player's idea. Return valid JSON only with keys: title, genre, tone (one of survival, cyber, fantasy, romance, detective, space), desc, hero, stats (two short strings), start (must be start), scenes (object). Include exactly 6 concise scenes with IDs start, clue, ally, danger, truth, ending where possible. Each scene must have label, speaker, title, line (one spoken line), text (2 vivid sentences), mood, and choices (3 choices, each an array [short tag, player-facing choice, nextSceneId]). Every choice target must exist in scenes. Include meaningful consequences and varied moods/locations. No graphic violence, no existing copyrighted characters or franchises. The tone should match the idea and be suitable for a teen audience.`,
      input: JSON.stringify({ idea: idea.trim(), genre, hero, mood, playerPreferences }),
      text: { format: { type: "json_object" } }
    });
    const story = JSON.parse(response.output_text);
    if (!story.title || !story.scenes || !story.scenes.start) throw new Error("Generated story missing required fields");
    story.id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    story.tags = ["Your story", "AI generated"];
    res.json(story);
  } catch (e) {
    console.error("Custom story generation error:", e.message);
    res.status(502).json({ error: "AI generation failed: "+String(e.message||"Unknown error").slice(0,220) });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`The Last Signal at http://localhost:${port}; serving ${indexPath}`));
