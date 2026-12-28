import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import publicRoutes from './routes/public.js';
import pointsRoutes from './routes/points.js';
import registrationRoutes from './routes/registrations.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

// Trust Render's reverse proxy so rate limiting reads client IP accurately
app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json({ limit: '256kb' }));

const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');

const allowedOrigins = [
  ...(process.env.ALLOWED_ORIGINS || '').split(','),
  process.env.FRONTEND_URL || '',
  'http://localhost:5173',
]
  .map(normalizeOrigin)
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// Basic API rate limiting
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

const registrationLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'TOO_MANY_REQUESTS', message: 'Too many registration attempts. Try again shortly.' },
});

app.use('/api', apiLimiter);
app.use('/api/registrations', registrationLimiter);

// Health check endpoint (pinged by the Loading Screen to wake Render)
app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'belgavi-battlegrounds-server',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/public', publicRoutes);
app.use('/api/points', pointsRoutes);
app.use('/api', registrationRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Endpoint not found.' });
});

// Error handler
app.use((err, _req, res, _next) => {
  if (err?.message === 'Not allowed by CORS') {
    return res.status(403).json({ error: 'CORS_BLOCKED', message: 'Origin not permitted.' });
  }
  console.error('[server] unhandled error:', err?.message);
  return res.status(500).json({ error: 'SERVER_ERROR', message: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Belgavi Battlegrounds server listening on port ${PORT}`);
});
