/**
 * Memory Builder Service — The Core Correlation & Fusion Engine
 * Correlates disparate multimedia files (photos, voice notes, documents, video)
 * into coherent, unified MemoryEvents using weighted multi-attribute similarity.
 */

const MemoryEvent = require('../../models/MemoryEvent');
const MediaFile = require('../../models/MediaFile');
const llmService = require('./llmService');
const embeddingService = require('./embeddingService');
const { parseMemoryDate, isUncertainDate } = require('../../utils/dateParser');

class MemoryBuilder {
  constructor() {
    this.FUSION_THRESHOLD = 0.40;
  }

  /**
   * Calculate Jaccard / Overlap similarity between two arrays of names/strings
   */
  calculatePeopleOverlap(peopleA = [], peopleB = []) {
    if (!peopleA.length || !peopleB.length) return 0;
    const setA = new Set(peopleA.map((p) => p.toLowerCase().trim()).filter(Boolean));
    const setB = new Set(peopleB.map((p) => p.toLowerCase().trim()).filter(Boolean));
    if (!setA.size || !setB.size) return 0;

    let intersection = 0;
    for (const item of setA) {
      for (const other of setB) {
        if (item === other || (item.length > 3 && other.includes(item)) || (other.length > 3 && item.includes(other))) {
          intersection++;
          break;
        }
      }
    }
    const union = new Set([...setA, ...setB]).size;
    return union > 0 ? intersection / union : 0;
  }

  /**
   * Calculate date closeness score between two date strings.
   * Returns 0 if either date is missing or marked uncertain.
   */
  calculateDateCloseness(dateA = '', dateB = '') {
    if (isUncertainDate(dateA) || isUncertainDate(dateB)) return 0;
    const strA = dateA.toString().trim();
    const strB = dateB.toString().trim();

    if (strA === strB) return 1.0;

    const parsedA = parseMemoryDate(strA);
    const parsedB = parseMemoryDate(strB);
    if (!parsedA || !parsedB) return 0;

    const yearA = parsedA.getUTCFullYear();
    const yearB = parsedB.getUTCFullYear();
    const diff = Math.abs(yearA - yearB);
    if (diff === 0) return 0.9;
    if (diff === 1) return 0.5;
    if (diff <= 3) return 0.2;
    return 0;
  }

  /**
   * Calculate location proximity similarity
   */
  calculateLocationProximity(locA = '', locB = '') {
    if (!locA || !locB) return 0;
    const a = locA.toLowerCase().trim();
    const b = locB.toLowerCase().trim();
    if (!a || !b) return 0;
    if (a === b) return 1.0;
    if (a.includes(b) || b.includes(a)) return 0.8;
    return 0;
  }

  /**
   * Calculate semantic title/category overlap using token Jaccard + lifeStage match
   */
  calculateSemanticOverlap(candA = {}, candB = {}) {
    let score = 0;
    if (candA.lifeStage && candB.lifeStage && candA.lifeStage === candB.lifeStage && candA.lifeStage !== 'other') {
      score += 0.45;
    }

    const tokenize = (s = '') => new Set(
      s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2)
    );
    const tokensA = tokenize(candA.eventName);
    const tokensB = tokenize(candB.eventName);
    if (tokensA.size > 0 && tokensB.size > 0) {
      let overlap = 0;
      for (const t of tokensA) {
        if (tokensB.has(t)) overlap++;
      }
      const union = new Set([...tokensA, ...tokensB]).size;
      score += 0.55 * (overlap / union);
    }

    return Math.min(1.0, score);
  }

  /**
   * Weighted multi-attribute correlation score (weights sum to 1.00):
   * score = 0.45 * peopleOverlap + 0.25 * dateCloseness + 0.15 * locationProximity + 0.15 * semanticOverlap
   */
  calculateCorrelationScore(candidate, existingEvent) {
    const peopleScore = this.calculatePeopleOverlap(candidate.people, existingEvent.people);
    const dateScore = this.calculateDateCloseness(candidate.date, existingEvent.date);
    const locScore = this.calculateLocationProximity(candidate.location, existingEvent.location);
    const semScore = this.calculateSemanticOverlap(candidate, existingEvent);

    const weightedScore = (0.45 * peopleScore) + (0.25 * dateScore) + (0.15 * locScore) + (0.15 * semScore);

    return {
      totalScore: Number(weightedScore.toFixed(3)),
      breakdown: {
        peopleScore: Number(peopleScore.toFixed(2)),
        dateScore: Number(dateScore.toFixed(2)),
        locScore: Number(locScore.toFixed(2)),
        semScore: Number(semScore.toFixed(2))
      }
    };
  }

  /**
   * Build or Fuse a candidate event for a patient from a processed MediaFile
   */
  async buildOrFuseMemory(mediaFileId) {
    const mediaFile = await MediaFile.findById(mediaFileId);
    if (!mediaFile) {
      throw new Error(`MediaFile with id ${mediaFileId} not found.`);
    }

    const patientId = mediaFile.patientId;

    const candidate = mediaFile.aiMetadata?.structuredEvent || {
      eventName: mediaFile.title || 'Uploaded Memory (Needs Review)',
      date: mediaFile.approxDate || 'Unknown Date (Needs Verification)',
      location: mediaFile.location || '',
      people: mediaFile.people || [],
      lifeStage: mediaFile.category || 'other',
      summary: mediaFile.description || mediaFile.extractedText || mediaFile.transcription || 'Uploaded media awaiting caregiver verification.',
      confidenceScore: 0.5,
      uncertainFields: mediaFile.approxDate ? [] : ['date'],
      needsVerificationReason: mediaFile.approxDate ? '' : 'Date missing; please verify.'
    };

    const existingEvents = await MemoryEvent.find({ patientId }).populate('sourceFiles');

    let bestMatch = null;
    let highestScore = 0;
    let scoreDetails = null;

    for (const evt of existingEvents) {
      const alreadyIncluded = evt.sourceFiles.some((sf) => sf._id.toString() === mediaFile._id.toString());
      if (alreadyIncluded) {
        return {
          action: 'already_linked',
          event: evt,
          similarityScore: 1,
          scoreDetails: null,
          reason: 'Media file is already linked to this MemoryEvent (duplicate prevented).'
        };
      }

      const { totalScore, breakdown } = this.calculateCorrelationScore(candidate, evt);
      if (totalScore > highestScore) {
        highestScore = totalScore;
        bestMatch = evt;
        scoreDetails = breakdown;
      }
    }

    console.log(`[MemoryBuilder] Candidate "${candidate.eventName}" best correlation: ${highestScore} (threshold ${this.FUSION_THRESHOLD})`);

    if (bestMatch && highestScore >= this.FUSION_THRESHOLD) {
      const updatedSourceIds = [...bestMatch.sourceFiles.map((s) => s._id), mediaFile._id];
      const fusedData = await llmService.fuseSummaries(bestMatch, candidate, updatedSourceIds.length);

      bestMatch.eventName = fusedData.eventName;
      bestMatch.date = fusedData.date;
      bestMatch.sortDate = parseMemoryDate(fusedData.date);
      bestMatch.location = fusedData.location;
      bestMatch.people = fusedData.people;
      bestMatch.lifeStage = fusedData.lifeStage;
      bestMatch.summary = fusedData.summary;
      bestMatch.confidenceScore = fusedData.confidenceScore;
      bestMatch.uncertainFields = fusedData.uncertainFields || [];
      bestMatch.conflicts = fusedData.conflicts || [];
      bestMatch.needsVerificationReason = fusedData.needsVerificationReason || '';
      bestMatch.sourceFiles = updatedSourceIds;
      bestMatch.caregiverReviewed = false;
      bestMatch.lastEditedBy = 'MemoryBuilder (Fused)';

      const textToEmbed = `${bestMatch.eventName}. Date: ${bestMatch.date}. Location: ${bestMatch.location}. People: ${bestMatch.people.join(', ')}. ${bestMatch.summary}`;
      bestMatch.embedding = await embeddingService.embed(textToEmbed);

      await bestMatch.save();

      return {
        action: 'merged',
        event: bestMatch,
        similarityScore: highestScore,
        scoreDetails,
        fusedWithTitle: bestMatch.eventName,
        reason: `Correlated via people (${scoreDetails?.peopleScore}), date (${scoreDetails?.dateScore}), location (${scoreDetails?.locScore}), semantics (${scoreDetails?.semScore})`
      };
    }

    const textToEmbed = `${candidate.eventName}. Date: ${candidate.date}. Location: ${candidate.location}. People: ${(candidate.people || []).join(', ')}. ${candidate.summary}`;
    const embedding = await embeddingService.embed(textToEmbed);

    const newEvent = new MemoryEvent({
      patientId,
      eventName: candidate.eventName,
      date: candidate.date,
      sortDate: parseMemoryDate(candidate.date),
      lifeStage: candidate.lifeStage,
      location: candidate.location,
      people: candidate.people,
      summary: candidate.summary,
      confidenceScore: candidate.confidenceScore || 0.7,
      uncertainFields: candidate.uncertainFields || [],
      conflicts: [],
      needsVerificationReason: candidate.needsVerificationReason || '',
      sourceFiles: [mediaFile._id],
      caregiverReviewed: false,
      lastEditedBy: 'MemoryBuilder (New)',
      embedding
    });

    await newEvent.save();

    return {
      action: 'created',
      event: newEvent,
      similarityScore: highestScore,
      scoreDetails,
      reason: 'New unique memory event constructed.'
    };
  }
}

module.exports = new MemoryBuilder();
