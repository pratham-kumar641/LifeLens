const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');
const { getJwtSecret } = require('../middleware/authMiddleware');

const generateToken = (id, role = 'caregiver', extra = {}) => {
  return jwt.sign({ id, role, ...extra }, getJwtSecret(), {
    expiresIn: '30d'
  });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: { message: 'Name, email, and password are required.', code: 'MISSING_FIELDS' }
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        error: { message: 'Password must be at least 6 characters long.', code: 'WEAK_PASSWORD' }
      });
    }

    const normalizedEmail = email.toString().trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({
        error: { message: 'An account with this email already exists.', code: 'EMAIL_ALREADY_EXISTS' }
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Always assign 'caregiver' on public registration to prevent privilege escalation
    const user = await User.create({
      name: name.toString().trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'caregiver'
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
    const { patientId, caregiverEmail, patientName, pin } = req.body;
    if (!pin || (!patientId && !caregiverEmail)) {
      return res.status(400).json({
        error: { message: 'Patient ID (or Caregiver Email) and 4-digit PIN are required.', code: 'PIN_REQUIRED' }
      });
    }

    const cleanPin = pin.toString().trim();
    let patient = null;

    if (patientId) {
      patient = await Patient.findById(patientId.toString().trim());
    } else if (caregiverEmail) {
      const caregiver = await User.findOne({ email: caregiverEmail.toString().trim().toLowerCase() });
      if (caregiver) {
        const query = { caregiverId: caregiver._id, patientPin: cleanPin };
        if (patientName && patientName.trim()) {
          query.name = new RegExp(`^${patientName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
        }
        patient = await Patient.findOne(query);
      }
    }

    if (!patient || !patient.patientPin || patient.patientPin !== cleanPin) {
      return res.status(401).json({
        error: { message: 'Invalid patient credentials or incorrect PIN.', code: 'INVALID_PIN' }
      });
    }

    const token = jwt.sign(
      { patientId: patient._id, role: 'patient_mode' },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.status(200).json({
      success: true,
      token,
      patient: {
        id: patient._id,
        _id: patient._id,
        name: patient.name,
        profilePhoto: patient.profilePhoto,
        relationship: patient.relationship
      }
    });
  } catch (err) {
    next(err);
  }
};
