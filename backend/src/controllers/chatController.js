const ChatSession = require('../models/ChatSession');
const Patient = require('../models/Patient');
const embeddingService = require('../services/ai/embeddingService');
const vectorStore = require('../services/ai/vectorStore');
const llmService = require('../services/ai/llmService');

exports.queryCompanion = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { question, sender = 'patient' } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        error: { message: 'Question cannot be empty.', code: 'EMPTY_QUESTION' }
      });
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        error: { message: 'Patient not found.', code: 'PATIENT_NOT_FOUND' }
      });
    }

    // 1. Generate query embedding
    const queryEmbedding = await embeddingService.embed(question);

    // 2. Vector search across ONLY caregiver-reviewed confirmed memories
    const retrievedScoredEvents = await vectorStore.query(queryEmbedding, 4, {
      patientId,
      caregiverReviewed: true
    });

    // 3. Grounded LLM Memory Answer
    const { answer, usedEventIds, sources } = await llmService.answerQuestion(
      question.trim(),
      retrievedScoredEvents,
      patient
    );

    // 4. Save to chat session history
    const chatRecord = await ChatSession.create({
      patientId,
      sender,
      question: question.trim(),
      answer,
      retrievedEventIds: usedEventIds
    });

    res.status(200).json({
      success: true,
      data: {
        id: chatRecord._id,
        question: chatRecord.question,
        answer: chatRecord.answer,
        sources,
        timestamp: chatRecord.timestamp
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getChatHistory = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const history = await ChatSession.find({ patientId })
      .populate('retrievedEventIds', 'eventName date location lifeStage')
      .sort({ timestamp: 1 });

    res.status(200).json({
      success: true,
      count: history.length,
      history
    });
  } catch (err) {
    next(err);
  }
};

exports.clearChatHistory = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    await ChatSession.deleteMany({ patientId });

    res.status(200).json({
      success: true,
      message: 'Chat history cleared successfully.'
    });
  } catch (err) {
    next(err);
  }
};
