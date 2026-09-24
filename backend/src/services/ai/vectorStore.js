/**
 * Vector Store for Semantic Memory Retrieval
 * Supports fast cosine similarity retrieval across confirmed memory events.
 */
const MemoryEvent = require('../../models/MemoryEvent');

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

  async upsert(memoryEventId, embedding) {
    if (!memoryEventId || !embedding) return;
    await MemoryEvent.findByIdAndUpdate(memoryEventId, { embedding });
  }

  async query(queryEmbedding, topK = 4, filter = {}) {
    const queryConditions = {
      ...filter
    };

    // Retrieve candidate memories (only caregiverReviewed by default for RAG)
    const events = await MemoryEvent.find(queryConditions).populate('sourceFiles');

    if (!events || events.length === 0) {
      return [];
    }

    const scored = events.map(evt => {
      let score = 0;
      if (evt.embedding && evt.embedding.length > 0) {
        score = this.cosineSimilarity(queryEmbedding, evt.embedding);
      }
      return {
        event: evt,
        score
      };
    });

    // Sort descending by similarity score
    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, topK);
  }
}

module.exports = new VectorStore();
