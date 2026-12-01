const mongoose = require('mongoose');

const memoryEventSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  eventName: {
    type: String,
    required: [true, 'Event name is required'],
    trim: true
  },
  date: {
    type: String,
    required: [true, 'Approximate date or year is required'],
    trim: true
  },
  sortDate: {
    type: Date,
    default: null,
    index: true
  },
  lifeStage: {
    type: String,
    enum: ['childhood', 'education', 'career', 'marriage', 'family', 'travel', 'achievements', 'friends', 'other'],
    default: 'other',
    index: true
  },
  location: {
    type: String,
    default: '',
    trim: true
  },
  people: [{
    type: String,
    trim: true
  }],
  summary: {
    type: String,
    required: [true, 'Summary narrative is required'],
    trim: true
  },
  confidenceScore: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.85
  },
  sourceFiles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MediaFile'
  }],
  caregiverReviewed: {
    type: Boolean,
    default: false,
    index: true
  },
  uncertainFields: [{
    type: String,
    trim: true
  }],
  conflicts: [{
    field: String,
    values: [String],
    resolution: String
  }],
  needsVerificationReason: {
    type: String,
    default: ''
  },
  lastEditedBy: {
    type: String,
    default: 'system'
  },
  embedding: {
    type: [Number],
    default: []
  }
}, { timestamps: true });

// Create text index for simple keyword fallback searches
memoryEventSchema.index({
  eventName: 'text',
  summary: 'text',
  location: 'text',
  people: 'text'
});

module.exports = mongoose.model('MemoryEvent', memoryEventSchema);
