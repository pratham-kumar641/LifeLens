const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');

const generateToken = (id, role = 'caregiver', extra = {}) => {
  return jwt.sign({ id, role, ...extra }, process.env.JWT_SECRET || 'lifelens_super_secure_jwt_secret_key_2026_dementia_care', {
    expiresIn: '30d'
  });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: { message: 'Name, email, and password are required.', code: 'MISSING_FIELDS' }
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({
        error: { message: 'An account with this email already exists.', code: 'EMAIL_ALREADY_EXISTS' }
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'caregiver'
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: { message: 'Please provide email and password.', code: 'MISSING_CREDENTIALS' }
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        error: { message: 'Invalid email or password.', code: 'INVALID_CREDENTIALS' }
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        error: { message: 'Invalid email or password.', code: 'INVALID_CREDENTIALS' }
      });
    }

    const token = generateToken(user._id, user.role);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: req.user
    });
  } catch (err) {
    next(err);
  }
};

exports.patientPinLogin = async (req, res, next) => {
  try {
    const { patientId, pin } = req.body;
    if (!patientId || !pin) {
      return res.status(400).json({
        error: { message: 'Patient ID and PIN are required.', code: 'PIN_REQUIRED' }
      });
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        error: { message: 'Patient not found.', code: 'PATIENT_NOT_FOUND' }
      });
    }

    if (patient.patientPin && patient.patientPin !== pin) {
      return res.status(401).json({
        error: { message: 'Incorrect PIN for this patient.', code: 'INVALID_PIN' }
      });
    }

    const token = jwt.sign(
      { patientId: patient._id, role: 'patient_mode' },
      process.env.JWT_SECRET || 'lifelens_super_secure_jwt_secret_key_2026_dementia_care',
      { expiresIn: '7d' }
    );

    res.status(200).json({
      success: true,
      token,
      patient: {
        id: patient._id,
        name: patient.name,
        profilePhoto: patient.profilePhoto,
        relationship: patient.relationship
      }
    });
  } catch (err) {
    next(err);
  }
};
