const fs = require('fs');
const { resolveProvider, getMimeType, callOpenAIWhisper, callGeminiGenerate } = require('./providerClient');

/**
 * Speech-to-Text AI Service (Pluggable OpenAI Whisper / Gemini Audio / Honest Fallback)
 */
class SpeechService {
  async transcribe(filePath, metadata = {}, patientContext = {}) {
    const activeProvider = resolveProvider(process.env.SPEECH_PROVIDER || 'mock');
    console.log(`[SpeechService] Running speech transcription using provider: ${activeProvider}`);

    if (activeProvider === 'openai') {
      try {
        const transcript = await callOpenAIWhisper(filePath);
        return {
          transcript,
          detectedLanguage: 'en',
          confidenceScore: 0.9,
          isMock: false
        };
      } catch (err) {
        console.warn(`[SpeechService] OpenAI Whisper failed (${err.message}). Falling back to offline mode.`);
      }
    } else if (activeProvider === 'gemini') {
      try {
        if (!fs.existsSync(filePath)) throw new Error('Audio file not found on disk.');
        const base64 = fs.readFileSync(filePath).toString('base64');
        const mime = getMimeType(filePath);
        const raw = await callGeminiGenerate({
          systemPrompt: 'Transcribe the spoken words in this audio accurately. Do not invent any words not spoken. Return strict JSON: { "transcript": string, "detectedLanguage": string, "confidenceScore": number }',
          jsonMode: true,
          parts: [
            { text: `Context: Patient ${patientContext.name || ''}, Title: ${metadata.title || ''}` },
            { inlineData: { mimeType: mime, data: base64 } }
          ]
        });
        const parsed = JSON.parse(raw);
        return {
          transcript: parsed.transcript || '',
          detectedLanguage: parsed.detectedLanguage || 'en',
          confidenceScore: typeof parsed.confidenceScore === 'number' ? parsed.confidenceScore : 0.88,
          isMock: false
        };
      } catch (err) {
        console.warn(`[SpeechService] Gemini Audio failed (${err.message}). Falling back to offline mode.`);
      }
    }

    return this._offlineFallbackTranscribe(metadata);
  }

  _offlineFallbackTranscribe(metadata) {
    const hasDesc = Boolean(metadata.description && metadata.description.trim());
    const transcript = hasDesc
      ? `Caregiver note for audio "${metadata.title || metadata.originalName || 'recording'}": ${metadata.description}`
      : `Audio recording "${metadata.title || metadata.originalName || 'recording'}" uploaded. Live speech-to-text is not configured; caregiver review required to transcribe.`;

    return {
      transcript,
      detectedLanguage: 'en',
      confidenceScore: hasDesc ? 0.55 : 0.35,
      isMock: true,
      uncertain: true
    };
  }
}

module.exports = new SpeechService();
