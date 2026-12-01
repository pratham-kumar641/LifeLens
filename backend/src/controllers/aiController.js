const path = require('path');
const MediaFile = require('../models/MediaFile');
const Patient = require('../models/Patient');
const visionService = require('../services/ai/visionService');
const speechService = require('../services/ai/speechService');
const ocrService = require('../services/ai/ocrService');
const llmService = require('../services/ai/llmService');
const memoryBuilder = require('../services/ai/memoryBuilder');
const { verifyPatientOwnership } = require('../middleware/authMiddleware');

/**
 * Internal helper to run the complete AI pipeline on a single MediaFile
 */
const executeAiPipelineForMediaFile = async (mediaFileId) => {
  const mediaFile = await MediaFile.findById(mediaFileId);
  if (!mediaFile) {
    throw new Error('MediaFile not found.');
  }

  const patient = await Patient.findById(mediaFile.patientId);
  const patientContext = patient ? { name: patient.name, id: patient._id } : {};

  mediaFile.processingStatus = 'processing';
  await mediaFile.save();

  const fullDiskPath = path.join(__dirname, '../../', mediaFile.fileUrl);
  let extractedRawText = '';
  let stage2Details = {};

  try {
    // STAGE 2: EXTRACTION
    if (mediaFile.fileType === 'image') {
      const visionResult = await visionService.analyzeImage(fullDiskPath, mediaFile, patientContext);
      stage2Details = visionResult;
      extractedRawText = `${visionResult.description} (Scene: ${visionResult.scene}. Objects: ${visionResult.objects.join(', ')})`;
      if (visionResult.people && visionResult.people.length > 0) {
        mediaFile.people = Array.from(new Set([...(mediaFile.people || []), ...visionResult.people]));
      }
    } else if (mediaFile.fileType === 'audio') {
      const speechResult = await speechService.transcribe(fullDiskPath, mediaFile, patientContext);
      stage2Details = speechResult;
      mediaFile.transcription = speechResult.transcript;
      extractedRawText = speechResult.transcript;
    } else if (mediaFile.fileType === 'document') {
      const ocrResult = await ocrService.extractText(fullDiskPath, mediaFile, patientContext);
      stage2Details = ocrResult;
      mediaFile.extractedText = ocrResult.text;
      extractedRawText = ocrResult.text;
    } else if (mediaFile.fileType === 'video') {
      // Combined video extraction
      const speechResult = await speechService.transcribe(fullDiskPath, mediaFile, patientContext);
      const visionResult = await visionService.analyzeImage(fullDiskPath, mediaFile, patientContext);
      stage2Details = { speech: speechResult, vision: visionResult };
      mediaFile.transcription = speechResult.transcript;
      extractedRawText = `Video Transcript: ${speechResult.transcript}. Visual Description: ${visionResult.description}`;
    }

    // STAGE 3: INFORMATION EXTRACTION (LLM)
    const structuredEvent = await llmService.extractStructuredEvent(
      extractedRawText,
      mediaFile,
      mediaFile.fileType,
      patientContext
    );

    mediaFile.aiMetadata = {
      stage2: stage2Details,
      structuredEvent,
      processedAt: new Date()
    };
    mediaFile.processingStatus = 'processed';
    await mediaFile.save();

    // STAGE 4: MEMORY BUILDER (Fusion & Correlation Engine)
    const builderResult = await memoryBuilder.buildOrFuseMemory(mediaFile._id, patientContext);

    return {
      mediaFileId: mediaFile._id,
      status: 'success',
      stage2: stage2Details,
      stage3: structuredEvent,
      stage4: builderResult
    };
  } catch (err) {
    console.error(`[AIPipeline] Error processing MediaFile ${mediaFileId}:`, err);
    mediaFile.processingStatus = 'failed';
    mediaFile.errorMessage = err.message;
    await mediaFile.save();
    throw err;
  }
};

exports.executeAiPipelineForMediaFile = executeAiPipelineForMediaFile;

exports.processMediaFile = async (req, res, next) => {
  try {
    const { mediaFileId } = req.params;
    const mediaFile = await MediaFile.findById(mediaFileId);
    if (!mediaFile) {
      return res.status(404).json({
        error: { message: 'MediaFile not found.', code: 'MEDIA_NOT_FOUND' }
      });
    }
    const patient = await verifyPatientOwnership(req, res, mediaFile.patientId);
    if (!patient) return;

    const result = await executeAiPipelineForMediaFile(mediaFileId);
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
};

exports.processAllForPatient = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const pendingFiles = await MediaFile.find({
      patientId,
      processingStatus: { $in: ['queued', 'failed'] }
    });

    const results = [];
    for (const file of pendingFiles) {
      try {
        const res = await executeAiPipelineForMediaFile(file._id);
        results.push(res);
      } catch (e) {
        results.push({ mediaFileId: file._id, status: 'failed', error: e.message });
      }
    }

    res.status(200).json({
      success: true,
      processedCount: results.length,
      results
    });
  } catch (err) {
    next(err);
  }
};

const { resolveProvider } = require('../services/ai/providerClient');

exports.getAiConfigStatus = (req, res) => {
  const providers = {
    vision: resolveProvider(process.env.VISION_PROVIDER || 'mock'),
    speech: resolveProvider(process.env.SPEECH_PROVIDER || 'mock'),
    ocr: resolveProvider(process.env.OCR_PROVIDER || 'mock'),
    llm: resolveProvider(process.env.LLM_PROVIDER || 'mock'),
    embedding: resolveProvider(process.env.EMBEDDING_PROVIDER || 'mock')
  };
  const isMockMode = Object.values(providers).every((p) => p === 'mock');

  res.status(200).json({
    success: true,
    providers,
    isMockMode
  });
};
