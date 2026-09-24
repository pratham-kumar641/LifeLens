const mongoose = require('mongoose');

const mediaFileSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  fileType: {
    type: String,
    enum: ['image', 'video', 'audio', 'document'],
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  uploadDate: {
    type: Date,
    default: Date.now
  },
  processingStatus: {
    type: String,
    enum: ['queued', 'processing', 'processed', 'failed'],
    default: 'queued',
    index: true
  },
  extractedText: {
    type: String,
    default: ''
  },
  transcription: {
    type: String,
    default: ''
  },
  aiMetadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  title: {
    type: String,
    default: ''
  },
  approxDate: {
    type: String,
    default: ''
  },
  location: {
    type: String,
    default: ''
  },
  people: [{
    type: String,
    trim: true
  }],
  description: {
    type: String,
    default: ''
  },
  category: {
    type: String,
    enum: ['childhood', 'education', 'career', 'marriage', 'family', 'travel', 'achievements', 'friends', 'other'],
    default: 'other'
  },
  errorMessage: {
    type: String,
    default: ''
  }
}, { timestamps: true });

module.exports = mongoose.model('MediaFile', mediaFileSchema);
