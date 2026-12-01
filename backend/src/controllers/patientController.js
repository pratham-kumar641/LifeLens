const fs = require('fs');
const path = require('path');
const Patient = require('../models/Patient');
const MemoryEvent = require('../models/MemoryEvent');
const MediaFile = require('../models/MediaFile');
const ChatSession = require('../models/ChatSession');

exports.getPatients = async (req, res, next) => {
  try {
    const patients = await Patient.find({ caregiverId: req.user._id }).sort({ createdAt: -1 });

    // Attach counts for each patient
    const results = await Promise.all(patients.map(async (patient) => {
      const totalMemories = await MemoryEvent.countDocuments({ patientId: patient._id });
      const confirmedMemories = await MemoryEvent.countDocuments({ patientId: patient._id, caregiverReviewed: true });
      const pendingFiles = await MediaFile.countDocuments({ patientId: patient._id, processingStatus: { $in: ['queued', 'processing'] } });
      const totalFiles = await MediaFile.countDocuments({ patientId: patient._id });

      return {
        ...patient.toObject(),
        stats: {
          totalMemories,
          confirmedMemories,
          pendingFiles,
          totalFiles
        }
      };
    }));

    res.status(200).json({
      success: true,
      count: results.length,
      patients: results
    });
  } catch (err) {
    next(err);
  }
};

exports.createPatient = async (req, res, next) => {
  try {
    const {
      name,
      dateOfBirth,
      gender,
      relationship,
      profilePhoto,
      medicalNotes,
      importantPeople,
      importantPlaces,
      additionalInfo,
      patientPin
    } = req.body;

    if (!name || !dateOfBirth) {
      return res.status(400).json({
        error: { message: 'Patient name and date of birth are required.', code: 'VALIDATION_ERROR' }
      });
    }

    const patient = await Patient.create({
      caregiverId: req.user._id,
      name,
      dateOfBirth,
      gender: gender || 'Male',
      relationship: relationship || 'Family Member',
      profilePhoto: profilePhoto || '',
      medicalNotes: medicalNotes || '',
      importantPeople: Array.isArray(importantPeople) ? importantPeople : (importantPeople ? importantPeople.split(',').map(s => s.trim()) : []),
      importantPlaces: Array.isArray(importantPlaces) ? importantPlaces : (importantPlaces ? importantPlaces.split(',').map(s => s.trim()) : []),
      additionalInfo: additionalInfo || '',
      patientPin: patientPin || '1234'
    });

    res.status(201).json({
      success: true,
      patient
    });
  } catch (err) {
    next(err);
  }
};

exports.getPatientById = async (req, res, next) => {
  try {
    const patient = req.targetPatient || await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({
        error: { message: 'Patient not found.', code: 'PATIENT_NOT_FOUND' }
      });
    }

    const totalMemories = await MemoryEvent.countDocuments({ patientId: patient._id });
    const confirmedMemories = await MemoryEvent.countDocuments({ patientId: patient._id, caregiverReviewed: true });
    const pendingReviewMemories = await MemoryEvent.countDocuments({ patientId: patient._id, caregiverReviewed: false });
    const totalFiles = await MediaFile.countDocuments({ patientId: patient._id });

    const patientObj = patient.toObject();
    // Strip caregiver-only sensitive fields when accessed in patient_mode
    if (req.patientAccess) {
      delete patientObj.patientPin;
      delete patientObj.medicalNotes;
      delete patientObj.caregiverId;
    }

    res.status(200).json({
      success: true,
      patient: {
        ...patientObj,
        stats: {
          totalMemories,
          confirmedMemories,
          pendingReviewMemories,
          totalFiles
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.updatePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({
        error: { message: 'Patient not found.', code: 'PATIENT_NOT_FOUND' }
      });
    }

    if (patient.caregiverId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        error: { message: 'Not authorized to update this patient.', code: 'FORBIDDEN' }
      });
    }

    const fieldsToUpdate = ['name', 'dateOfBirth', 'gender', 'relationship', 'profilePhoto', 'medicalNotes', 'importantPeople', 'importantPlaces', 'additionalInfo', 'patientPin'];
    fieldsToUpdate.forEach(field => {
      if (req.body[field] !== undefined) {
        if ((field === 'importantPeople' || field === 'importantPlaces') && typeof req.body[field] === 'string') {
          patient[field] = req.body[field].split(',').map(s => s.trim()).filter(Boolean);
        } else {
          patient[field] = req.body[field];
        }
      }
    });

    await patient.save();

    res.status(200).json({
      success: true,
      patient
    });
  } catch (err) {
    next(err);
  }
};

exports.deletePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({
        error: { message: 'Patient not found.', code: 'PATIENT_NOT_FOUND' }
      });
    }

    if (patient.caregiverId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        error: { message: 'Not authorized to delete this patient.', code: 'FORBIDDEN' }
      });
    }

    // Cascade delete physical uploaded files (skip shared sample_* demo files)
    const mediaFiles = await MediaFile.find({ patientId: patient._id });
    for (const mf of mediaFiles) {
      if (mf.fileUrl && mf.fileUrl.startsWith('/uploads/')) {
        const filename = path.basename(mf.fileUrl);
        if (!filename.startsWith('sample_')) {
          const diskPath = path.join(__dirname, '../../uploads', filename);
          if (fs.existsSync(diskPath)) {
            fs.unlink(diskPath, () => {});
          }
        }
      }
    }

    // Cascade delete related records
    await MemoryEvent.deleteMany({ patientId: patient._id });
    await MediaFile.deleteMany({ patientId: patient._id });
    await ChatSession.deleteMany({ patientId: patient._id });
    await Patient.findByIdAndDelete(patient._id);

    res.status(200).json({
      success: true,
      message: 'Patient profile and all related memories deleted successfully.'
    });
  } catch (err) {
    next(err);
  }
};
