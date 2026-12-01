const { resolveProvider, callOpenAIEmbedding, callGeminiEmbedding } = require('./providerClient');
const { tokenizeForSearch } = require('../../utils/textTokenizer');

/**
 * Embedding Service (Pluggable OpenAI / Gemini / Deterministic Local Fallback)
 */
class EmbeddingService {
  constructor() {
    this.dimension = 128;
  }

  async embed(text) {
    if (!text || typeof text !== 'string') {
      return new Array(this.dimension).fill(0);
    }

    const activeProvider = resolveProvider(process.env.EMBEDDING_PROVIDER || 'mock');

    if (activeProvider === 'openai') {
      try {
        const vec = await callOpenAIEmbedding(text);
        if (vec.length > 0) return vec;
      } catch (err) {
        console.warn(`[EmbeddingService] OpenAI embed failed (${err.message}). Falling back to local vector.`);
      }
    } else if (activeProvider === 'gemini') {
      try {
        const vec = await callGeminiEmbedding(text);
        if (vec.length > 0) return vec;
      } catch (err) {
        console.warn(`[EmbeddingService] Gemini embed failed (${err.message}). Falling back to local vector.`);
      }
    }

    return this._localHashEmbed(text);
  }

  _localHashEmbed(text) {
    const tokens = tokenizeForSearch(text, 2);

    const vector = new Array(this.dimension).fill(0);

    tokens.forEach((token) => {
      let h1 = 0;
      let h2 = 0;
      for (let i = 0; i < token.length; i++) {
        h1 = (h1 * 31 + token.charCodeAt(i)) >>> 0;
        h2 = (h2 * 37 + token.charCodeAt(i) * (i + 1)) >>> 0;
      }
      vector[h1 % this.dimension] += 1.0;
      vector[h2 % this.dimension] += 0.5;
    });

    let norm = 0;
    for (let i = 0; i < this.dimension; i++) {
      norm += vector[i] * vector[i];
    }
    norm = Math.sqrt(norm);

    if (norm > 0) {
      for (let i = 0; i < this.dimension; i++) {
        vector[i] = Number((vector[i] / norm).toFixed(6));
      }
    }

    return vector;
  }
}

module.exports = new EmbeddingService();
