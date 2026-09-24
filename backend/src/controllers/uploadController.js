const path = require('path');
const MediaFile = require('../models/MediaFile');
const aiController = require('./aiController');

const getFileTypeFromMime = (mime, filename) => {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  const ext = path.extname(filename).toLowerCase();
  if (['.pdf', '.doc', '.docx', '.txt'].includes(ext)) return 'document';
  return 'document';
};

exports.uploadPatientFiles = async (req, res, next) => {
  try {
    const patientId = req.params.patientId || req.body.patientId;
    if (!patientId) {
      return res.status(400).json({
        error: { message: 'Patient ID is required.', code: 'PATIENT_ID_REQUIRED' }
      });
    }

    if (!req.files && !req.file) {
      return res.status(400).json({
        error: { message: 'No file uploaded.', code: 'NO_FILE_UPLOADED' }
      });
    }

    const uploadedFiles = req.files || [req.file];
    const {
      title,
      approxDate,
      location,
      people,
      description,
      category,
      autoProcess = 'true'
    } = req.body;

    const parsedPeople = Array.isArray(people)
      ? people
      : (people ? people.split(',').map(p => p.trim()).filter(Boolean) : []);

    const createdMediaFiles = [];

    for (const file of uploadedFiles) {
      const fileType = getFileTypeFromMime(file.mimetype, file.originalname);
      const fileUrl = `/uploads/${file.filename}`;

      const mediaFile = await MediaFile.create({
        patientId,
        fileType,
        fileUrl,
        originalName: file.originalname,
        processingStatus: 'queued',
        title: title || file.originalname.replace(/\.[^/.]+$/, ''),
        approxDate: approxDate || '',
        location: location || '',
        people: parsedPeople,
        description: description || '',
        category: category || 'other'
      });

      createdMediaFiles.push(mediaFile);
    }

    // Trigger AI processing pipeline if requested
    const shouldProcess = autoProcess === 'true' || autoProcess === true;
    const processResults = [];

    if (shouldProcess) {
      for (const mf of createdMediaFiles) {
        try {
          const result = await aiController.executeAiPipelineForMediaFile(mf._id);
          processResults.push(result);
        } catch (procErr) {
          console.error(`[Upload] Auto processing failed for ${mf._id}:`, procErr.message);
        }
      }
    }

    res.status(201).json({
      success: true,
      count: createdMediaFiles.length,
      files: createdMediaFiles,
      processResults
    });
  } catch (err) {
    next(err);
  }
};

exports.getPatientMediaFiles = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const files = await MediaFile.find({ patientId }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: files.length,
      files
    });
  } catch (err) {
    next(err);
  }
};
