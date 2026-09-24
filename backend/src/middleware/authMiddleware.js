const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      error: {
        message: 'Authentication token required.',
        code: 'AUTH_TOKEN_MISSING'
      }
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'lifelens_super_secure_jwt_secret_key_2026_dementia_care');

    if (decoded.role === 'patient_mode') {
      req.patientAccess = { patientId: decoded.patientId };
      req.user = { role: 'patient' };
      return next();
    }

    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({
        error: {
          message: 'User no longer exists.',
          code: 'USER_NOT_FOUND'
        }
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      error: {
        message: 'Invalid or expired token.',
        code: 'AUTH_TOKEN_INVALID'
      }
    });
  }
};

const requirePatientAccess = async (req, res, next) => {
  const patientId = req.params.patientId || req.params.id || req.body.patientId;
  if (!patientId) {
    return res.status(400).json({
      error: {
        message: 'Patient ID is required.',
        code: 'PATIENT_ID_REQUIRED'
      }
    });
  }

  try {
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        error: {
          message: 'Patient not found.',
          code: 'PATIENT_NOT_FOUND'
        }
      });
    }

    // If patient mode token matches
    if (req.patientAccess && req.patientAccess.patientId === patient._id.toString()) {
      req.targetPatient = patient;
      return next();
    }

    // If caregiver, ensure caregiver owns this patient
    if (req.user && req.user._id) {
      if (patient.caregiverId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          error: {
            message: 'You are not authorized to access this patient profile.',
            code: 'FORBIDDEN_PATIENT_ACCESS'
          }
        });
      }
      req.targetPatient = patient;
      return next();
    }

    return res.status(403).json({
      error: {
        message: 'Unauthorized access.',
        code: 'UNAUTHORIZED'
      }
    });
  } catch (err) {
    return res.status(500).json({
      error: {
        message: err.message,
        code: 'SERVER_ERROR'
      }
    });
  }
};

module.exports = { protect, requirePatientAccess };
