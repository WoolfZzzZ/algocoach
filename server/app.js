import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { ENV } from './config/env.js';
import { sendSuccess } from './utils/apiResponse.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import codeforcesRoutes from './routes/codeforcesRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import geminiRoutes from './routes/geminiRoutes.js';

const app = express();

// Security and CORS
const allowedOrigins = [
  ENV.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (ENV.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health Check API
app.get('/api/health', (req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const dbState = dbStates[mongoose.connection.readyState] || 'unknown';

  return sendSuccess(
    res,
    {
      service: 'AlgoCoach API',
      status: 'healthy',
      port: Number(ENV.PORT),
      environment: ENV.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: dbState,
        name: mongoose.connection.name || 'uninitialized',
        host: mongoose.connection.host || 'none',
      },
    },
    'AlgoCoach backend service is running smoothly'
  );
});

// Root welcome route
app.get('/', (req, res) => {
  return sendSuccess(
    res,
    {
      project: 'AlgoCoach — Personalized Competitive Programming Coach',
      documentation: '/api/health',
      version: '1.0.0',
    },
    'Welcome to AlgoCoach API'
  );
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/codeforces', codeforcesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/ai', geminiRoutes);

// Error Handling Middleware
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
