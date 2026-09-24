const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  caregiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Patient name is required'],
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required']
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    default: 'Male'
  },
  relationship: {
    type: String,
    default: 'Father',
    trim: true
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  medicalNotes: {
    type: String,
    default: ''
  },
  importantPeople: [{
    type: String,
    trim: true
  }],
  importantPlaces: [{
    type: String,
    trim: true
  }],
  additionalInfo: {
    type: String,
    default: ''
  },
  patientPin: {
    type: String,
    default: '1234'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Patient', patientSchema);
