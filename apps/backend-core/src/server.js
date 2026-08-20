// server.js
// XYZ AI — Core Backend Entry Point

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import attendanceRoutes from './routes/attendance.routes.js';
import chatRoutes from './routes/chat.routes.js';
import voiceRoutes from './routes/voice.routes.js';
import authRoutes from './routes/auth.routes.js';
import gradesRoutes from './routes/grades.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authenticateToken } from './middleware/auth.js';
import studentsRoutes from "./routes/students.routes.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// ---------------------------------------------------------------------------
// Global Security & Parsing Middleware
// ---------------------------------------------------------------------------
app.use(helmet());
app.use(
  cors({
    origin: (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(
  "/api/students",
  authenticateToken,
  studentsRoutes
);
// Global rate limiter — mitigates brute force / abuse against the AI endpoints
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again shortly.' },
});
app.use(globalLimiter);

// ---------------------------------------------------------------------------
// Health Check (unauthenticated — required for load balancers / uptime bots)
// ---------------------------------------------------------------------------
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'xyz-ai-backend', timestamp: Date.now() });
});

// ---------------------------------------------------------------------------
// Public Routes (login/token issuance only — no data access)
// ---------------------------------------------------------------------------
app.use('/api/auth', authRoutes);

// ---------------------------------------------------------------------------
// Protected Routes — every request below requires a valid JWT.
// Role-specific authorization is enforced INSIDE each route via requireRole().
// ---------------------------------------------------------------------------
app.use('/api/chat', authenticateToken, chatRoutes);
app.use('/api/voice', authenticateToken, voiceRoutes);
app.use('/api/grades', authenticateToken, gradesRoutes);
app.use('/api/attendance', authenticateToken, attendanceRoutes);
// ---------------------------------------------------------------------------
// 404 + Centralized Error Handling
// ---------------------------------------------------------------------------
app.use(notFoundHandler);
app.use(errorHandler);

// ---------------------------------------------------------------------------
// Process-level safety nets — never let the process die silently in prod
// ---------------------------------------------------------------------------
process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught Exception:', err);
  process.exit(1);
});

app.listen(PORT, () => {
  console.log(`✅ XYZ AI backend running on port ${PORT}`);
});

export default app;
