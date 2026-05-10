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
app.use('/api/settings', require('./routes/settings'));

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

// 404 handler
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Internal server error' });
});

async function startServer() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI environment variable is required');
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET environment variable is required');
  const mongoUri = process.env.MONGO_URI;



  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message));

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log('✅ MongoDB connected:', mongoUri.replace(/\/\/.*@/, '//***@'));

  // No auto-seeding / demo data in production.
  // Admin should create data via REST APIs, and configure TimeSlots through /api/timeslots.


  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
}

startServer().catch((err) => {
  console.error('❌ Startup failed:', err.message);
  process.exit(1);
});
