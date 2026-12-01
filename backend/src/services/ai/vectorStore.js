/**
 * Vector Store for Semantic Memory Retrieval
 * Combines cosine similarity over embeddings with lightweight keyword overlap
 * so retrieval remains accurate both with live embeddings and offline fallback vectors.
 */
const MemoryEvent = require('../../models/MemoryEvent');
const { tokenizeForSearch } = require('../../utils/textTokenizer');

const extractKeywords = (text = '') => tokenizeForSearch(text, 3);

class VectorStore {
  cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0 || vecA.length !== vecB.length) {
      return 0;
    }
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  keywordOverlapScore(queryText, event) {
    const qTokens = extractKeywords(queryText);
    if (qTokens.length === 0) return 0;
    const docText = `${event.eventName} ${event.date} ${event.location} ${(event.people || []).join(' ')} ${event.lifeStage} ${event.summary}`.toLowerCase();
    let matches = 0;
    for (const token of qTokens) {
      if (docText.includes(token)) matches++;
    }
    return matches / qTokens.length;
  }

  async upsert(memoryEventId, embedding) {
    if (!memoryEventId || !embedding) return;
    await MemoryEvent.findByIdAndUpdate(memoryEventId, { embedding });
  }

  async query(queryEmbedding, topK = 4, filter = {}, queryText = '') {
    const events = await MemoryEvent.find({ ...filter }).populate('sourceFiles');

    if (!events || events.length === 0) {
      return [];
    }

    const scored = events.map((evt) => {
      let vecScore = 0;
      if (evt.embedding && evt.embedding.length > 0 && queryEmbedding && evt.embedding.length === queryEmbedding.length) {
        vecScore = this.cosineSimilarity(queryEmbedding, evt.embedding);
      }
      const kwScore = queryText ? this.keywordOverlapScore(queryText, evt) : 0;
      const score = queryText ? Math.max(vecScore, (0.35 * vecScore) + (0.65 * kwScore)) : vecScore;
      return {
        event: evt,
        score,
        kwScore
      };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }
}

module.exports = new VectorStore();
