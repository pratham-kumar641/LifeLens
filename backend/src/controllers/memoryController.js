const MemoryEvent = require('../models/MemoryEvent');
const MediaFile = require('../models/MediaFile');
const embeddingService = require('../services/ai/embeddingService');
const vectorStore = require('../services/ai/vectorStore');
const { verifyPatientOwnership } = require('../middleware/authMiddleware');
const { parseMemoryDate } = require('../utils/dateParser');

exports.getMemories = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { reviewed, lifeStage } = req.query;

    const filter = { patientId };
    if (req.patientAccess) {
      // Patients in patient_mode may only view caregiver-confirmed memories
      filter.caregiverReviewed = true;
    } else if (reviewed !== undefined) {
      filter.caregiverReviewed = reviewed === 'true';
    }
    if (lifeStage) {
      filter.lifeStage = lifeStage;
    }

    const memories = await MemoryEvent.find(filter).populate('sourceFiles').sort({ sortDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: memories.length,
      memories
    });
  } catch (err) {
    next(err);
  }
};

exports.getMemoryById = async (req, res, next) => {
  try {
    const memory = await MemoryEvent.findById(req.params.id).populate('sourceFiles');
    if (!memory) {
      return res.status(404).json({
        error: { message: 'Memory event not found.', code: 'MEMORY_NOT_FOUND' }
      });
    }

    const patient = await verifyPatientOwnership(req, res, memory.patientId);
    if (!patient) return;

    if (req.patientAccess && !memory.caregiverReviewed) {
      return res.status(403).json({
        error: { message: 'Unverified memory cannot be accessed in patient mode.', code: 'FORBIDDEN' }
      });
    }

    res.status(200).json({
      success: true,
      memory
    });
  } catch (err) {
    next(err);
  }
};

exports.updateMemory = async (req, res, next) => {
  try {
    const memory = await MemoryEvent.findById(req.params.id);
    if (!memory) {
      return res.status(404).json({
        error: { message: 'Memory event not found.', code: 'MEMORY_NOT_FOUND' }
      });
    }

    const patient = await verifyPatientOwnership(req, res, memory.patientId);
    if (!patient) return;

    const {
      eventName,
      date,
      lifeStage,
      location,
      people,
      summary,
      confidenceScore
    } = req.body;

    if (eventName) memory.eventName = eventName;
    if (date) {
      memory.date = date;
      memory.sortDate = parseMemoryDate(date);
    }
    if (lifeStage) memory.lifeStage = lifeStage;
    if (location !== undefined) memory.location = location;
    if (summary) memory.summary = summary;
    if (confidenceScore !== undefined) memory.confidenceScore = confidenceScore;
    if (people) {
      memory.people = Array.isArray(people) ? people : people.split(',').map(s => s.trim()).filter(Boolean);
    }

    memory.uncertainFields = [];
    memory.conflicts = [];
    memory.needsVerificationReason = '';
    memory.lastEditedBy = req.user?.name || 'Caregiver';

    // Re-generate embedding on update
    const textToEmbed = `${memory.eventName}. Date: ${memory.date}. Location: ${memory.location}. People: ${memory.people.join(', ')}. ${memory.summary}`;
    memory.embedding = await embeddingService.embed(textToEmbed);

    await memory.save();

    res.status(200).json({
      success: true,
      memory
    });
  } catch (err) {
    next(err);
  }
};

exports.confirmMemory = async (req, res, next) => {
  try {
    const memory = await MemoryEvent.findById(req.params.id).populate('sourceFiles');
    if (!memory) {
      return res.status(404).json({
        error: { message: 'Memory event not found.', code: 'MEMORY_NOT_FOUND' }
      });
    }

    const patient = await verifyPatientOwnership(req, res, memory.patientId);
    if (!patient) return;

    memory.caregiverReviewed = true;
    memory.verificationStatus = 'verified';
    memory.uncertainFields = [];
    memory.needsVerificationReason = '';
    memory.lastEditedBy = req.user?.name || 'Caregiver (Approved)';

    // Ensure embedding is generated and up to date for vector store
    if (!memory.embedding || memory.embedding.length === 0) {
      const textToEmbed = `${memory.eventName}. Date: ${memory.date}. Location: ${memory.location}. People: ${memory.people.join(', ')}. ${memory.summary}`;
      memory.embedding = await embeddingService.embed(textToEmbed);
    }

    await memory.save();

    res.status(200).json({
      success: true,
      message: 'Memory event confirmed and added to Digital Memory Twin.',
      memory
    });
  } catch (err) {
    next(err);
  }
};

exports.searchMemories = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { q, category } = req.query;
    const onlyConfirmed = req.patientAccess ? 'true' : (req.query.onlyConfirmed || 'false');

    if (!q || !q.trim()) {
      const filter = { patientId };
      if (onlyConfirmed === 'true') filter.caregiverReviewed = true;
      if (category) filter.lifeStage = category;
      const all = await MemoryEvent.find(filter).populate('sourceFiles').sort({ date: 1 });
      return res.status(200).json({ success: true, count: all.length, results: all });
    }

    const queryText = q.trim();
    const queryEmbedding = await embeddingService.embed(queryText);

    const filter = { patientId };
    if (onlyConfirmed === 'true') filter.caregiverReviewed = true;
    if (category) filter.lifeStage = category;

    // Vector query
    const scoredResults = await vectorStore.query(queryEmbedding, 15, filter);

    // Also do fallback regex matching to ensure literal person/place names match 100%
    const regex = new RegExp(queryText, 'i');
    const keywordMatches = await MemoryEvent.find({
      ...filter,
      $or: [
        { eventName: regex },
        { location: regex },
        { people: regex },
        { summary: regex },
        { lifeStage: regex },
        { date: regex }
      ]
    }).populate('sourceFiles');

    // Combine and deduplicate
    const combinedMap = new Map();

    scoredResults.forEach(({ event, score }) => {
      combinedMap.set(event._id.toString(), {
        ...event.toObject(),
        relevanceScore: Number(score.toFixed(2))
      });
    });

    keywordMatches.forEach(event => {
      const id = event._id.toString();
      if (combinedMap.has(id)) {
        const existing = combinedMap.get(id);
        existing.relevanceScore = Math.max(existing.relevanceScore, 0.85);
      } else {
        combinedMap.set(id, {
          ...event.toObject(),
          relevanceScore: 0.80
        });
      }
    });

    const results = Array.from(combinedMap.values()).sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));

    res.status(200).json({
      success: true,
      count: results.length,
      query: queryText,
      results
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteMemory = async (req, res, next) => {
  try {
    const memory = await MemoryEvent.findById(req.params.id);
    if (!memory) {
      return res.status(404).json({
        error: { message: 'Memory event not found.', code: 'MEMORY_NOT_FOUND' }
      });
    }

    const patient = await verifyPatientOwnership(req, res, memory.patientId);
    if (!patient) return;

    await MemoryEvent.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Memory event deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
};
