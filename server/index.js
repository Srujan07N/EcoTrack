import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import connectDB from './config/db.js';
import User from './models/User.js';

// Import Routes
import authRoutes from './routes/auth.js';
import reportsRoutes from './routes/reports.js';
import workersRoutes from './routes/workers.js';
import wasteRoutes from './routes/waste.js';
import eventsRoutes from './routes/events.js';
import rewardsRoutes from './routes/rewards.js';
import themeRoutes from './routes/theme.js';
import analyticsRoutes from './routes/analytics.js';
import systemRoutes from './routes/system.js';
import locationsRoutes from './routes/locations.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Rate Limiting
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150, // max 150 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again after 15 minutes.' }
});

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'EcoTrack API Server',
    version: '1.0.0',
    timestamp: new Date()
  });
});

// Apply rate limiting on auth endpoints
app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/workers', workersRoutes);
app.use('/api/waste', wasteRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/rewards', rewardsRoutes);
app.use('/api/theme', themeRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/locations', locationsRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err.stack || err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error occurred.'
  });
});

// Safe database legacy password migration check
async function runLegacyPasswordMigration() {
  try {
    const unhashedUsers = await User.find({
      password: { $not: /^\$2[ab]\$/ }
    }).select('+password');
    if (unhashedUsers.length > 0) {
      console.log(`[Security Migration] Found ${unhashedUsers.length} legacy unhashed passwords. Hashing now...`);
      for (const u of unhashedUsers) {
        const salt = await bcrypt.genSalt(10);
        u.password = await bcrypt.hash(u.password, salt);
        await u.save();
      }
      console.log('[Security Migration] All legacy accounts successfully secured with bcrypt.');
    }
  } catch (err) {
    console.error('[Security Migration Error]', err.message);
  }
}

// Connect to DB and Start Server
connectDB().then(async () => {
  await runLegacyPasswordMigration();
  app.listen(PORT, () => {
    console.log(`[EcoTrack Server] Running on http://localhost:${PORT}`);
  });
});
