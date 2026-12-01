const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const errorHandler = require('./middleware/errorHandler');
const { protect, verifyPatientOwnership } = require('./middleware/authMiddleware');
const MediaFile = require('./models/MediaFile');

// Route imports
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const aiRoutes = require('./routes/aiRoutes');
const memoryRoutes = require('./routes/memoryRoutes');
const timelineRoutes = require('./routes/timelineRoutes');
const chatRoutes = require('./routes/chatRoutes');
const statsRoutes = require('./routes/statsRoutes');
const seedRoutes = require('./routes/seedRoutes');

const app = express();

const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173'
].filter(Boolean);

// Middlewares
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return cb(null, true);
    }
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Serve uploaded multimedia files ONLY to authorized caregivers or matching patient_mode sessions
const uploadsPath = path.join(__dirname, '../uploads');
app.get('/uploads/:filename', protect, async (req, res, next) => {
  try {
    const safeFilename = path.basename(req.params.filename);
    const fileUrl = `/uploads/${safeFilename}`;
    const mediaFile = await MediaFile.findOne({ fileUrl });

    if (!mediaFile) {
      return res.status(404).json({
        error: { message: 'Media file not found.', code: 'FILE_NOT_FOUND' }
      });
    }

    const patient = await verifyPatientOwnership(req, res, mediaFile.patientId);
    if (!patient) return;

    const fullPath = path.join(uploadsPath, safeFilename);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        error: { message: 'File missing on disk.', code: 'FILE_MISSING' }
      });
    }

    return res.sendFile(fullPath);
  } catch (err) {
    next(err);
  }
});

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date(),
    service: 'LifeLens Backend API & AI Engine',
    version: '1.0.0'
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/memories', memoryRoutes);
app.use('/api/timeline', timelineRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/seed', seedRoutes);

// Error Handling Middleware
app.use(errorHandler);

module.exports = app;
