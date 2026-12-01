const fs = require('fs');
const path = require('path');
const { resolveProvider, getMimeType, callOpenAIChat, callGeminiGenerate } = require('./providerClient');

/**
 * Vision AI Service (Pluggable OpenAI / Gemini / Honest Fallback)
 */
class VisionService {
  async analyzeImage(filePath, metadata = {}, patientContext = {}) {
    const activeProvider = resolveProvider(process.env.VISION_PROVIDER || 'mock');
    console.log(`[VisionService] Running image analysis using provider: ${activeProvider}`);

    if (activeProvider === 'openai') {
      try {
        return await this._openAiAnalyze(filePath, metadata, patientContext);
      } catch (err) {
        console.warn(`[VisionService] OpenAI Vision failed (${err.message}). Falling back to metadata/offline extraction.`);
      }
    } else if (activeProvider === 'gemini') {
      try {
        return await this._geminiAnalyze(filePath, metadata, patientContext);
      } catch (err) {
        console.warn(`[VisionService] Gemini Vision failed (${err.message}). Falling back to metadata/offline extraction.`);
      }
    }

    return this._offlineFallbackAnalyze(filePath, metadata, patientContext);
  }

  async _openAiAnalyze(filePath, metadata, patientContext) {
    if (!fs.existsSync(filePath)) throw new Error('Image file not found on disk.');
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.svg') {
      return this._analyzeSvgText(filePath, metadata, patientContext);
    }

    const base64 = fs.readFileSync(filePath).toString('base64');
    const mime = getMimeType(filePath);
    const systemPrompt = `You are a careful visual memory analyst for an elderly care platform.
Describe ONLY what is visibly present in the image and any caregiver-provided context.
NEVER invent names, dates, or locations that are not supported by the image or context.
Return strict JSON: { "people": string[], "objects": string[], "scene": string, "description": string, "confidenceScore": number }`;

    const contextText = `Patient: ${patientContext.name || 'Unknown'}. Caregiver clues: Title="${metadata.title || ''}", Date="${metadata.approxDate || ''}", Location="${metadata.location || ''}", People="${(metadata.people || []).join(', ')}", Notes="${metadata.description || ''}".`;

    const raw = await callOpenAIChat({
      systemPrompt,
      jsonMode: true,
      userContent: [
        { type: 'text', text: contextText },
        { type: 'image_url', image_url: { url: `data:${mime};base64,${base64}` } }
      ]
    });

    const parsed = JSON.parse(raw);
    return {
      people: Array.from(new Set([...(metadata.people || []), ...(parsed.people || [])])),
      objects: parsed.objects || [],
      scene: parsed.scene || 'Photograph',
      description: parsed.description || metadata.description || 'Analyzed photograph.',
      confidenceScore: typeof parsed.confidenceScore === 'number' ? parsed.confidenceScore : 0.85,
      isMock: false
    };
  }

  async _geminiAnalyze(filePath, metadata, patientContext) {
    if (!fs.existsSync(filePath)) throw new Error('Image file not found on disk.');
    const ext = path.extname(filePath).toLowerCase();
    if (ext === '.svg') {
      return this._analyzeSvgText(filePath, metadata, patientContext);
    }

    const base64 = fs.readFileSync(filePath).toString('base64');
    const mime = getMimeType(filePath);
    const systemPrompt = `You are a careful visual memory analyst for an elderly care platform.
Describe ONLY what is visibly present in the image and any caregiver-provided context.
NEVER invent names, dates, or locations. Return strict JSON:
{ "people": string[], "objects": string[], "scene": string, "description": string, "confidenceScore": number }`;

    const contextText = `Patient: ${patientContext.name || 'Unknown'}. Caregiver clues: Title="${metadata.title || ''}", Date="${metadata.approxDate || ''}", Location="${metadata.location || ''}", People="${(metadata.people || []).join(', ')}", Notes="${metadata.description || ''}".`;

    const raw = await callGeminiGenerate({
      systemPrompt,
      jsonMode: true,
      parts: [
        { text: contextText },
        { inlineData: { mimeType: mime, data: base64 } }
      ]
    });

    const parsed = JSON.parse(raw);
    return {
      people: Array.from(new Set([...(metadata.people || []), ...(parsed.people || [])])),
      objects: parsed.objects || [],
      scene: parsed.scene || 'Photograph',
      description: parsed.description || metadata.description || 'Analyzed photograph.',
      confidenceScore: typeof parsed.confidenceScore === 'number' ? parsed.confidenceScore : 0.85,
      isMock: false
    };
  }

  _analyzeSvgText(filePath, metadata, patientContext) {
    const svgContent = fs.readFileSync(filePath, 'utf8');
    const textMatches = Array.from(svgContent.matchAll(/<text[^>]*>(.*?)<\/text>/gi))
      .map((m) => m[1].replace(/<[^>]+>/g, '').replace(/&bull;/g, '•').replace(/&amp;/g, '&').trim())
      .filter(Boolean);
    const extracted = textMatches.join(' | ');
    return {
      people: metadata.people?.length ? [...metadata.people] : (patientContext.name ? [patientContext.name] : []),
      objects: ['photograph', 'visual memory'],
      scene: metadata.location ? `Scene at ${metadata.location}` : 'Personal memory photograph',
      description: metadata.description || (extracted ? `Visual content: ${extracted}` : 'Uploaded SVG image.'),
      confidenceScore: extracted ? 0.78 : 0.55,
      isMock: true
    };
  }

  _offlineFallbackAnalyze(filePath, metadata, patientContext) {
    const ext = path.extname(filePath || '').toLowerCase();
    if (ext === '.svg' && fs.existsSync(filePath)) {
      return this._analyzeSvgText(filePath, metadata, patientContext);
    }

    const people = metadata.people && metadata.people.length > 0
      ? [...metadata.people]
      : (patientContext.name ? [patientContext.name] : []);
    const hasClues = Boolean(metadata.description || metadata.title || metadata.location || people.length);

    return {
      people: Array.from(new Set(people)),
      objects: ['photograph'],
      scene: metadata.location ? `Photograph at ${metadata.location}` : 'Uploaded photograph (offline mode — visual inspection required)',
      description: metadata.description
        ? `${metadata.description} (Note: Live Vision AI is not configured; caregiver verification recommended.)`
        : `Uploaded photograph "${metadata.title || metadata.originalName || 'image'}" (Live Vision AI not configured; please add or verify details).`,
      confidenceScore: hasClues ? 0.6 : 0.4,
      isMock: true,
      uncertain: true
    };
  }
}

module.exports = new VisionService();
