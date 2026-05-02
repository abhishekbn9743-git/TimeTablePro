require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/faculty',   require('./routes/faculty'));
app.use('/api/subjects',  require('./routes/subjects'));
app.use('/api/classes',   require('./routes/classes'));
app.use('/api/timetable', require('./routes/timetable'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/timeslots', require('./routes/timeSlots'));

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

// 404 handler
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Internal server error' });
});

async function startServer() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/timetable_db';

  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log('✅ MongoDB connected:', mongoUri.replace(/\/\/.*@/, '//***@'));

  // Auto-seed on first run
  const User = require('./models/User');
  const count = await User.countDocuments();
  if (count === 0) {
    console.log('🌱 Seeding initial data...');
    await require('./seed').run();
  }

  // Seed default time slots if none exist
  const TimeSlot = require('./models/TimeSlot');
  const tsCount = await TimeSlot.countDocuments();
  if (tsCount === 0) {
    await require('./seed').seedTimeSlots();
  }

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
}

startServer().catch((err) => {
  console.error('❌ Startup failed:', err.message);
  process.exit(1);
});
