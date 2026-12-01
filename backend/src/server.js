const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/db');
const { seedAnanyaAndRajesh } = require('./scripts/seedDemoAnanya');

const PORT = parseInt(process.env.PORT, 10) || 5000;

const startServer = async () => {
  try {
    await connectDB();
    if (process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEMO_SEED !== 'false') {
      await seedAnanyaAndRajesh();
    }
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(`  LifeLens Backend API Server running on port ${PORT}`);
      console.log(`  Health Check: http://127.0.0.1:${PORT}/api/health`);
      console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Failed to start LifeLens server:', err);
    process.exit(1);
  }
};

startServer();
