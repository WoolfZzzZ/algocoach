import app from './app.js';
import { ENV } from './config/env.js';
import { connectDB } from './config/db.js';
import { initializeCronJobs, stopCronJobs } from './jobs/dailySyncJob.js';

const startServer = async () => {
  try {
    // 1. Establish database connection
    await connectDB();

    // 2. Initialize scheduled cron tasks
    initializeCronJobs();

    // 3. Start HTTP server
    const server = app.listen(ENV.PORT, () => {
      console.log(`========================================================`);
      console.log(`🚀 AlgoCoach API Server running in ${ENV.NODE_ENV} mode`);
      console.log(`📡 URL: http://localhost:${ENV.PORT}`);
      console.log(`🩺 Health check: http://localhost:${ENV.PORT}/api/health`);
      console.log(`========================================================`);
    });

    // Graceful shutdown handling
    const shutdown = (signal) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      stopCronJobs();
      server.close(() => {
        console.log('[Server] HTTP connections closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error('[Server Error] Boot failed:', error);
    process.exit(1);
  }
};

startServer();
