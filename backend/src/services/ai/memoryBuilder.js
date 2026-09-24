/**
 * Memory Builder Service — The Core Correlation & Fusion Engine
 * Correlates disparate multimedia files (photos, voice notes, documents, video)
 * into coherent, unified MemoryEvents using weighted multi-attribute similarity.
 */

const MemoryEvent = require('../../models/MemoryEvent');
const MediaFile = require('../../models/MediaFile');
const llmService = require('./llmService');
const embeddingService = require('./embeddingService');

class MemoryBuilder {
  constructor() {
    this.FUSION_THRESHOLD = 0.40; // Weighted threshold to trigger fusion
  }

  /**
   * Calculate Jaccard / Overlap similarity between two arrays of names/strings
   */
  calculatePeopleOverlap(peopleA = [], peopleB = []) {
    if (!peopleA.length || !peopleB.length) return 0;
    const setA = new Set(peopleA.map(p => p.toLowerCase().trim()));
    const setB = new Set(peopleB.map(p => p.toLowerCase().trim()));
    let intersection = 0;
    for (const item of setA) {
      // Direct match or partial name match (e.g. "Sunita" in "Sunita Kumar")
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
   * Calculate date closeness score between two date strings (e.g., '1985-02-15' and '1985')
   */
  calculateDateCloseness(dateA = '', dateB = '') {
    if (!dateA || !dateB) return 0;
    const strA = dateA.toString().trim();
    const strB = dateB.toString().trim();

    if (strA === strB) return 1.0;

    const yearA = parseInt(strA.slice(0, 4), 10);
    const yearB = parseInt(strB.slice(0, 4), 10);

    if (isNaN(yearA) || isNaN(yearB)) return 0;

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
    if (a === b) return 1.0;
    if (a.includes(b) || b.includes(a)) return 0.8;
    return 0;
  }

  /**
   * Calculate semantic title/category overlap
   */
  calculateSemanticOverlap(candA = {}, candB = {}) {
    let score = 0;
    if (candA.lifeStage && candB.lifeStage && candA.lifeStage === candB.lifeStage && candA.lifeStage !== 'other') {
      score += 0.5;
    }
    const nameA = (candA.eventName || '').toLowerCase();
    const nameB = (candB.eventName || '').toLowerCase();
    if (nameA && nameB) {
      if (nameA === nameB) score += 0.5;
      else if (nameA.includes('wedding') && nameB.includes('wedding')) score += 0.5;
      else if (nameA.includes('marriage') && nameB.includes('marriage')) score += 0.5;
      else if (nameA.includes('job') && nameB.includes('job')) score += 0.5;
      else if (nameA.includes('school') && nameB.includes('school')) score += 0.5;
    }
    return Math.min(1.0, score);
  }

  /**
   * Weighted multi-attribute correlation score:
   * score = 0.5 * peopleOverlap + 0.3 * dateCloseness + 0.2 * locationProximity + 0.1 * semanticOverlap
   */
  calculateCorrelationScore(candidate, existingEvent) {
    const peopleScore = this.calculatePeopleOverlap(candidate.people, existingEvent.people);
    const dateScore = this.calculateDateCloseness(candidate.date, existingEvent.date);
    const locScore = this.calculateLocationProximity(candidate.location, existingEvent.location);
    const semScore = this.calculateSemanticOverlap(candidate, existingEvent);

    const weightedScore = (0.5 * peopleScore) + (0.3 * dateScore) + (0.2 * locScore) + (0.1 * semScore);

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
  async buildOrFuseMemory(mediaFileId, patientContext = {}) {
    const mediaFile = await MediaFile.findById(mediaFileId);
    if (!mediaFile) {
      throw new Error(`MediaFile with id ${mediaFileId} not found.`);
    }

    const patientId = mediaFile.patientId;

    // Structured candidate payload from MediaFile
    const candidate = mediaFile.aiMetadata?.structuredEvent || {
      eventName: mediaFile.title || 'Life Event',
      date: mediaFile.approxDate || '1985',
      location: mediaFile.location || 'Chandigarh',
      people: mediaFile.people || [],
      lifeStage: mediaFile.category || 'other',
      summary: mediaFile.description || mediaFile.extractedText || mediaFile.transcription || '',
      confidenceScore: 0.88
    };

    // Find all existing MemoryEvents for this patient
    const existingEvents = await MemoryEvent.find({ patientId }).populate('sourceFiles');

    let bestMatch = null;
    let highestScore = 0;
    let scoreDetails = null;

    for (const evt of existingEvents) {
      // Don't fuse if this media file is already in sourceFiles
      const alreadyIncluded = evt.sourceFiles.some(sf => sf._id.toString() === mediaFile._id.toString());
      if (alreadyIncluded) continue;

      const { totalScore, breakdown } = this.calculateCorrelationScore(candidate, evt);
      if (totalScore > highestScore) {
        highestScore = totalScore;
        bestMatch = evt;
        scoreDetails = breakdown;
      }
    }

    console.log(`[MemoryBuilder] Candidate "${candidate.eventName}" best correlation: ${highestScore} with threshold ${this.FUSION_THRESHOLD}`);

    if (bestMatch && highestScore >= this.FUSION_THRESHOLD) {
      // FUSE into existing event
      const updatedSourceIds = [...bestMatch.sourceFiles.map(s => s._id), mediaFile._id];
      const fusedData = await llmService.fuseSummaries(bestMatch, candidate, updatedSourceIds.length);

      bestMatch.eventName = fusedData.eventName;
      bestMatch.date = fusedData.date;
      bestMatch.location = fusedData.location;
      bestMatch.people = fusedData.people;
      bestMatch.lifeStage = fusedData.lifeStage;
      bestMatch.summary = fusedData.summary;
      bestMatch.confidenceScore = fusedData.confidenceScore;
      bestMatch.sourceFiles = updatedSourceIds;
      bestMatch.caregiverReviewed = false; // Mark for review on update
      bestMatch.lastEditedBy = 'MemoryBuilder (Fused)';

      // Re-embed unified summary
      const textToEmbed = `${bestMatch.eventName}. Date: ${bestMatch.date}. Location: ${bestMatch.location}. People: ${bestMatch.people.join(', ')}. ${bestMatch.summary}`;
      bestMatch.embedding = await embeddingService.embed(textToEmbed);

      await bestMatch.save();

      return {
        action: 'merged',
        event: bestMatch,
        similarityScore: highestScore,
        scoreDetails,
        fusedWithTitle: bestMatch.eventName,
        reason: `Correlated via people (${scoreDetails?.peopleScore}), date (${scoreDetails?.dateScore}), and location (${scoreDetails?.locScore})`
      };
    } else {
      // CREATE new MemoryEvent
      const textToEmbed = `${candidate.eventName}. Date: ${candidate.date}. Location: ${candidate.location}. People: ${(candidate.people || []).join(', ')}. ${candidate.summary}`;
      const embedding = await embeddingService.embed(textToEmbed);

      const newEvent = new MemoryEvent({
        patientId,
        eventName: candidate.eventName,
        date: candidate.date,
        lifeStage: candidate.lifeStage,
        location: candidate.location,
        people: candidate.people,
        summary: candidate.summary,
        confidenceScore: candidate.confidenceScore || 0.88,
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
}

module.exports = new MemoryBuilder();
