const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  return 'lifelens_dev_only_jwt_secret_change_in_prod';
};

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.query && req.query.token) {
    // Allow token via query string for authenticated <img>, <audio>, and file links
    token = req.query.token;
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
    const decoded = jwt.verify(token, getJwtSecret());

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

/**
 * Restricts route to authenticated caregivers/admins (blocks patient_mode tokens).
 */
const requireCaregiver = (req, res, next) => {
  if (!req.user || !req.user._id || req.user.role === 'patient' || req.patientAccess) {
    return res.status(403).json({
      error: {
        message: 'Caregiver authentication required for this action.',
        code: 'CAREGIVER_ONLY'
      }
    });
  }
  next();
};

/**
 * Verifies that the caller (caregiver owner, admin, or matching patient_mode token)
 * has access to the target patientId.
 */
const verifyPatientOwnership = async (req, res, patientId) => {
  if (!patientId) {
    res.status(400).json({
      error: {
        message: 'Patient ID is required.',
        code: 'PATIENT_ID_REQUIRED'
      }
    });
    return null;
  }

  const patient = await Patient.findById(patientId);
  if (!patient) {
    res.status(404).json({
      error: {
        message: 'Patient not found.',
        code: 'PATIENT_NOT_FOUND'
      }
    });
    return null;
  }

  // If patient mode token matches
  if (req.patientAccess && req.patientAccess.patientId === patient._id.toString()) {
    return patient;
  }

  // If caregiver, ensure caregiver owns this patient
  if (req.user && req.user._id) {
    if (patient.caregiverId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(403).json({
        error: {
          message: 'You are not authorized to access this patient profile.',
          code: 'FORBIDDEN_PATIENT_ACCESS'
        }
      });
      return null;
    }
    return patient;
  }

  res.status(403).json({
    error: {
      message: 'Unauthorized access.',
      code: 'UNAUTHORIZED'
    }
  });
  return null;
};

const requirePatientAccess = async (req, res, next) => {
  const patientId = req.params.patientId || req.params.id || req.body.patientId;
  try {
    const patient = await verifyPatientOwnership(req, res, patientId);
    if (!patient) return;
    req.targetPatient = patient;
    next();
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(404).json({
        error: { message: 'Patient not found.', code: 'PATIENT_NOT_FOUND' }
      });
    }
    return res.status(500).json({
      error: {
        message: err.message,
        code: 'SERVER_ERROR'
      }
    });
  }
};

module.exports = { protect, requireCaregiver, requirePatientAccess, verifyPatientOwnership, getJwtSecret };
