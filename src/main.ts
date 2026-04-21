/**
 * Main TypeScript Backend - Express.js Application
 * Real-Time Multilingual Voice AI Agent
 */

import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import expressWs from 'express-ws';
import { createClient } from 'redis';
import { v4 as uuidv4 } from 'uuid';
import voiceRouter, { setupVoiceRoutes } from './routers/voice.js';
import appointmentsRouter from './routers/appointments.js';
import type { Application } from 'express';

// Load environment variables
dotenv.config();

interface AppContext {
  redis: ReturnType<typeof createClient>;
  port: number;
  host: string;
}

const app: Express = express();
const PORT = parseInt(process.env.PORT || '8000', 10);
const HOST = process.env.HOST || '0.0.0.0';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Initialize express-ws for WebSocket support
expressWs(app);

// Setup WebSocket routes
setupVoiceRoutes(app);

// Initialize Redis client
const redis = createClient({
  url: REDIS_URL,
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req: Request, res: Response, next: Function) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    status: 'running',
    service: 'Voice AI Agent API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/appointments', appointmentsRouter);

// API Documentation endpoint
app.get('/docs', (req: Request, res: Response) => {
  const docs = {
    title: 'Voice AI Agent API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /',
      websocket: 'WS /voice/{patientId}',
      appointments: {
        create: 'POST /api/appointments/create',
        list: 'GET /api/appointments/list/{patientId}',
        update: 'PUT /api/appointments/{appointmentId}',
        delete: 'DELETE /api/appointments/{appointmentId}',
        check_availability: 'GET /api/appointments/availability',
      },
    },
    description:
      'Real-time multilingual voice-based clinical appointment booking system',
  };
  res.json(docs);
});

// Error handling middleware
app.use(
  (
    err: any,
    req: Request,
    res: Response,
    next: Function
  ) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
      timestamp: new Date().toISOString(),
    });
  }
);

// Start server
export async function startServer() {
  try {
    // Try to connect to Redis
    let redisConnected = false;
    try {
      await redis.connect();
      console.log('[✓] Redis Connected successfully');
      redisConnected = true;
    } catch (redisError) {
      console.warn('[⚠] Redis connection failed - running in development mode without caching');
      console.warn(`    Error: ${(redisError as any)?.message}`);
      console.warn('    To use Redis, ensure it is running at ' + REDIS_URL);
    }

    // Start listening
    const server = app.listen(PORT, HOST, () => {
      console.log(`🚀 Voice AI Agent API running at http://${HOST}:${PORT}`);
      console.log(`📚 API Documentation at http://${HOST}:${PORT}/docs`);
      console.log(`🎤 WebSocket endpoint at ws://${HOST}:${PORT}/voice/{patientId}`);
      if (!redisConnected) {
        console.log('⚠️  Running in development mode (Redis not available)');
      }
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      console.log('SIGTERM received, shutting down gracefully...');
      server.close(async () => {
        if (redisConnected) {
          await redis.quit();
        }
        process.exit(0);
      });
    });

    process.on('SIGINT', async () => {
      console.log('SIGINT received, shutting down gracefully...');
      server.close(async () => {
        if (redisConnected) {
          await redis.quit();
        }
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Export app and redis for use in routers
export { app, redis };

// Start the server only if this is the main module (not imported)
const scriptPath = process.argv[1].replace(/\\/g, '/');
const fileUrl = import.meta.url.replace(/\\/g, '/');
if (fileUrl.endsWith(scriptPath) || fileUrl === `file://${scriptPath}`) {
  startServer();
}
