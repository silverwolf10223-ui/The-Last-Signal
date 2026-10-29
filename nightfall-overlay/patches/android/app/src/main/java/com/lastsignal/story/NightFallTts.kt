package com.lastsignal.story

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.util.Log
import com.k2fsa.sherpa.onnx.OfflineTts
import com.k2fsa.sherpa.onnx.getOfflineTtsConfig
import java.util.Locale
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.max
import kotlin.math.min

/**
 * Fully local dialogue rendering using the APK-bundled KittenTTS nano model.
 * It never calls a server or asks Android to download a voice. Each named
 * character retains a stable speaker ID throughout the story.
 */
class NightFallTts(private val activity: MainActivity) {
    private val worker = Executors.newSingleThreadExecutor()
    private val request = AtomicInteger(0)
    @Volatile private var engine: OfflineTts? = null
    @Volatile private var audioTrack: AudioTrack? = null
    @Volatile private var disabled = false

    fun stop() {
        request.incrementAndGet()
        try { audioTrack?.pause() } catch (_: Exception) { }
        try { audioTrack?.flush() } catch (_: Exception) { }
    }

    fun shutdown() {
        stop()
        worker.execute {
            try { engine?.free() } catch (_: Exception) { }
            engine = null
        }
        worker.shutdown()
    }

    fun speak(text: String, speaker: String, mood: String, gender: String, rate: Float, pitch: Float) {
        val line = text.trim().take(750)
        if (line.isBlank()) return
        stop()
        val id = request.get()
        worker.execute {
            if (id != request.get()) return@execute
            try {
                if (disabled) throw IllegalStateException("Neural voice engine unavailable")
                val model = engine ?: run {
                    val config = getOfflineTtsConfig(
                        modelDir = "tts/kitten-nano-en-v0_1-fp16",
                        modelName = "model.fp16.onnx",
                        voices = "voices.bin",
                        lexicon = "lexicon-en-us.txt",
                        isKitten = true,
                        numThreads = 2,
                    )
                    OfflineTts(assetManager = activity.assets, config = config).also { engine = it }
                }
                val sid = speakerId(speaker, gender)
                val storySpeed = speedForMood(mood, rate)
                val audio = model.generate(line, sid = sid, speed = storySpeed)
                if (id != request.get()) return@execute
                require(audio.samples.isNotEmpty() && audio.sampleRate > 8000) { "No speech generated" }
                playAudio(audio.samples, audio.sampleRate, id)
            } catch (error: Throwable) {
                Log.e("NightFall", "Embedded neural voice failed; using offline device fallback", error)
                // A broken model should not repeatedly stall the player's story.
                if (error is UnsatisfiedLinkError || error is IllegalArgumentException) disabled = true
                if (id == request.get()) activity.runOnUiThread {
                    if (id == request.get()) activity.speakDevice(line, rate, pitch)
                }
            }
        }
    }

    /**
     * Ordered scene narration. Each line is synthesized and played completely
     * before the next begins; names retain stable male/female voice assignments.
     */
    fun speakScene(payload: String, rate: Float, pitch: Float) {
        val queue = mutableListOf<VoiceLine>()
        try {
            val source = org.json.JSONArray(payload)
            for (index in 0 until min(6, source.length())) {
                val part = source.optJSONObject(index) ?: continue
                val value = part.optString("text").trim().take(950)
                if (value.isNotBlank()) {
                    queue.add(VoiceLine(value, part.optString("speaker", "Narrator"),
                        part.optString("mood", "natural"), part.optString("gender", "")))
                }
            }
        } catch (error: Exception) {
            Log.w("NightFall", "Invalid scene voice queue", error)
            return
        }
        if (queue.isEmpty()) return
        stop()
        val id = request.get()
        worker.execute {
            try {
                if (disabled) throw IllegalStateException("Neural voice engine unavailable")
                val model = engine ?: run {
                    val config = getOfflineTtsConfig(
                        modelDir = "tts/kitten-nano-en-v0_1-fp16",
                        modelName = "model.fp16.onnx",
                        voices = "voices.bin",
                        lexicon = "lexicon-en-us.txt",
                        isKitten = true,
                        numThreads = 2,
                    )
                    OfflineTts(assetManager = activity.assets, config = config).also { engine = it }
                }
                for (line in queue) {
                    if (id != request.get()) return@execute
                    val sid = speakerId(line.speaker, line.gender)
                    val audio = model.generate(line.text, sid = sid,
                        speed = speedForMood(line.mood, rate))
                    if (id != request.get()) return@execute
                    require(audio.samples.isNotEmpty() && audio.sampleRate > 8000) {
                        "No scene speech generated"
                    }
                    playAudio(audio.samples, audio.sampleRate, id)
                }
            } catch (error: Throwable) {
                Log.e("NightFall", "Scene voice sequence failed; using system narration", error)
                if (error is UnsatisfiedLinkError || error is IllegalArgumentException) disabled = true
                if (id == request.get()) activity.runOnUiThread {
                    if (id == request.get()) activity.speakDevice(
                        queue.joinToString(" ") { it.text }.take(1800), rate, pitch)
                }
            }
        }
    }

    private data class VoiceLine(val text: String, val speaker: String,
        val mood: String, val gender: String)

    private fun playAudio(samples: FloatArray, sampleRate: Int, id: Int) {
        val channel = AudioFormat.CHANNEL_OUT_MONO
        val encoding = AudioFormat.ENCODING_PCM_FLOAT
        val required = AudioTrack.getMinBufferSize(sampleRate, channel, encoding)
        require(required > 0) { "Cannot initialize audio output" }
        val track = AudioTrack.Builder()
            .setAudioAttributes(AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAudioFormat(AudioFormat.Builder().setSampleRate(sampleRate)
                .setChannelMask(channel).setEncoding(encoding).build())
            .setTransferMode(AudioTrack.MODE_STREAM)
            .setBufferSizeInBytes(max(required, sampleRate))
            .build()
        audioTrack = track
        try {
            track.play()
            var offset = 0
            while (offset < samples.size && id == request.get()) {
                val count = min(4096, samples.size - offset)
                val written = track.write(samples, offset, count, AudioTrack.WRITE_BLOCKING)
                if (written <= 0) break
                offset += written
            }
        } finally {
            if (audioTrack === track) audioTrack = null
            try { track.stop() } catch (_: Exception) { }
            track.release()
        }
    }

    private fun speedForMood(mood: String, rate: Float): Float {
        val words = mood.lowercase(Locale.US)
        val adjustment = when {
            Regex("panic|urgent|chase|battle|excited|joy|action").containsMatchIn(words) -> 1.09f
            Regex("sad|grief|quiet|sadness|romance|tender|whisper|mystery").containsMatchIn(words) -> 0.93f
            else -> 1.0f
        }
        return (rate * adjustment).coerceIn(0.78f, 1.22f)
    }

    private fun speakerId(speaker: String, genderHint: String): Int {
        val normalized = speaker.substringBefore('·').substringBefore(':').trim()
            .lowercase(Locale.US)
        if (normalized == "narrator") return 4 // Stable, distinct narrator voice.
        val first = normalized.split(Regex("[^a-z]+" )).firstOrNull().orEmpty()
        val femaleNames = setOf("maya", "aria", "luna", "sora", "yuna", "mei", "emma", "ava",
            "mia", "zoe", "rose", "hana", "rin", "sakura", "aiko", "nina", "elena", "alice",
            "lyra", "nova", "iris", "selene", "mira", "riley", "jess", "claire", "sophie")
        val maleNames = setOf("kai", "ren", "ryu", "leo", "noah", "liam", "ethan", "jack",
            "adam", "alex", "max", "akira", "hiro", "kenji", "dylan", "james", "oliver",
            "lucas", "felix", "rowan", "orion", "miles", "ryan", "jace", "ezra")
        val hint = genderHint.lowercase(Locale.US)
        val isFemale = when {
            hint.startsWith("f") || hint == "woman" || hint == "girl" -> true
            hint.startsWith("m") || hint == "man" || hint == "boy" -> false
            Regex("queen|princess|mother|daughter|sister|woman|girl|actress|she/her").containsMatchIn(normalized) -> true
            Regex("king|prince|father|son|brother|man|boy|actor|he/him").containsMatchIn(normalized) -> false
            first in femaleNames -> true
            first in maleNames -> false
            else -> (normalized.hashCode() and 1) == 1
        }
        // Official KittenTTS v0.1 speaker IDs are 0/2/4/6 male, 1/3/5/7 female.
        val characterVariant = (normalized.hashCode().toLong() and 0x7fffffffL).rem(4L).toInt()
        return characterVariant * 2 + if (isFemale) 1 else 0
    }
}
