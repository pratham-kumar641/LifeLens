const Patient = require('../models/Patient');
const MemoryEvent = require('../models/MemoryEvent');
const MediaFile = require('../models/MediaFile');
const ChatSession = require('../models/ChatSession');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const caregiverId = req.user._id;

    // Get all patients belonging to this caregiver
    const patients = await Patient.find({ caregiverId });
    const patientIds = patients.map(p => p._id);

    const totalPatients = patients.length;
    const totalMemories = await MemoryEvent.countDocuments({ patientId: { $in: patientIds } });
    const confirmedMemories = await MemoryEvent.countDocuments({ patientId: { $in: patientIds }, caregiverReviewed: true });
    const pendingReviewMemories = await MemoryEvent.countDocuments({ patientId: { $in: patientIds }, caregiverReviewed: false });
    const pendingAiFiles = await MediaFile.countDocuments({ patientId: { $in: patientIds }, processingStatus: { $in: ['queued', 'processing'] } });
    const totalFiles = await MediaFile.countDocuments({ patientId: { $in: patientIds } });

    // Recent memories
    const recentMemories = await MemoryEvent.find({ patientId: { $in: patientIds } })
      .populate('patientId', 'name profilePhoto')
      .populate('sourceFiles')
      .sort({ updatedAt: -1 })
      .limit(6);

    // Recent uploads
    const recentFiles = await MediaFile.find({ patientId: { $in: patientIds } })
      .populate('patientId', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        totalPatients,
        totalMemories,
        confirmedMemories,
        pendingReviewMemories,
        pendingAiFiles,
        totalFiles
      },
      recentMemories,
      recentFiles
    });
  } catch (err) {
    next(err);
  }
};
