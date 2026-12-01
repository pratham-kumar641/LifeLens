const fs = require('fs');
const path = require('path');
const { resolveProvider, getMimeType, callGeminiGenerate } = require('./providerClient');

/**
 * OCR Service for Document Text Extraction (Pluggable Gemini / Local Text / Honest Fallback)
 */
class OcrService {
  async extractText(filePath, metadata = {}, patientContext = {}) {
    const ext = path.extname(filePath || '').toLowerCase();

    // Always extract real text from plain text or SVG files directly
    if (fs.existsSync(filePath) && (ext === '.txt' || ext === '.svg')) {
      const content = fs.readFileSync(filePath, 'utf8');
      const cleaned = ext === '.svg'
        ? Array.from(content.matchAll(/<text[^>]*>(.*?)<\/text>/gi))
            .map((m) => m[1].replace(/<[^>]+>/g, '').replace(/&bull;/g, '•').replace(/&amp;/g, '&').trim())
            .filter(Boolean)
            .join('\n')
        : content.trim();

      if (cleaned) {
        return {
          text: cleaned,
          confidenceScore: 0.9,
          isMock: false
        };
      }
    }

    const activeProvider = resolveProvider(process.env.OCR_PROVIDER || 'mock');
    console.log(`[OcrService] Running document text extraction using provider: ${activeProvider}`);

    if (activeProvider === 'gemini' && fs.existsSync(filePath)) {
      try {
        const base64 = fs.readFileSync(filePath).toString('base64');
        const mime = getMimeType(filePath);
        const raw = await callGeminiGenerate({
          systemPrompt: 'Extract all readable text from this document accurately without inventing missing details. Return strict JSON: { "text": string, "confidenceScore": number }',
          jsonMode: true,
          parts: [
            { text: `Document for ${patientContext.name || 'patient'}: ${metadata.title || ''}` },
            { inlineData: { mimeType: mime, data: base64 } }
          ]
        });
        const parsed = JSON.parse(raw);
        return {
          text: parsed.text || '',
          confidenceScore: typeof parsed.confidenceScore === 'number' ? parsed.confidenceScore : 0.88,
          isMock: false
        };
      } catch (err) {
        console.warn(`[OcrService] Gemini OCR failed (${err.message}). Falling back to offline mode.`);
      }
    }

    return this._offlineFallbackExtract(metadata);
  }

  _offlineFallbackExtract(metadata) {
    const hasDesc = Boolean(metadata.description && metadata.description.trim());
    const text = hasDesc
      ? `Document "${metadata.title || metadata.originalName || 'record'}": ${metadata.description}`
      : `Document "${metadata.title || metadata.originalName || 'record'}" uploaded. Live OCR is not configured for binary documents; caregiver verification required.`;

    return {
      text,
      confidenceScore: hasDesc ? 0.55 : 0.35,
      isMock: true,
      uncertain: true
    };
  }
}

module.exports = new OcrService();
