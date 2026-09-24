const mongoose = require('mongoose');

const chatSessionSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  sender: {
    type: String,
    enum: ['patient', 'caregiver'],
    default: 'patient'
  },
  question: {
    type: String,
    required: true,
    trim: true
  },
  answer: {
    type: String,
    required: true,
    trim: true
  },
  retrievedEventIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MemoryEvent'
  }],
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('ChatSession', chatSessionSchema);
