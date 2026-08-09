
'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const helmet = require('helmet');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'changeme-secret';

// ─── Security Headers ────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',')
    : ['http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));

// ─── Rate Limiters ────────────────────────────────────────────────────────────

/**
 * Global rate limiter – applies to every request reaching the gateway.
 * 200 requests per 15-minute window per IP.
 */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests, please try again later.',
    retryAfter: '15 minutes'
  }
});

/**
 * Strict limiter for auth endpoints (login / register) to prevent brute-force.
 * 10 requests per 15-minute window per IP.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  }
});

/**
 * Speed limiter – progressively slows down repeated requests.
 * After 50 requests in 15 min, each subsequent request is delayed by 500 ms
 * (max delay 20 s).
 */
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 50,
  delayMs: 500,
  maxDelayMs: 20000
});

/**
 * Payment / sensitive endpoints – tighter limit.
 * 30 requests per 15-minute window per IP.
 */
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Rate limit exceeded for payment endpoints.',
    retryAfter: '15 minutes'
  }
});

// Apply global limiter & speed limiter to all routes
app.use(globalLimiter);
app.use(speedLimiter);

// ─── Authentication Middleware ────────────────────────────────────────────────

/**
 * Validates the Bearer JWT token or X-API-Key header.
 * Public routes (auth endpoints) bypass this check.
 */
function authenticate(req, res, next) {
  // Allow health-check without auth
  if (req.path === '/health') return next();

  // Public auth routes – no token required
  const publicPaths = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/refresh'
  ];
  if (publicPaths.some(p => req.path.startsWith(p))) return next();

  // Check X-API-Key header (service-to-service)
  const apiKey = req.headers['x-api-key'];
  if (apiKey) {
    const validKeys = (process.env.API_KEYS || '').split(',').filter(Boolean);
    if (validKeys.includes(apiKey)) return next();
    return res.status(401).json({ error: 'Invalid API key' });
  }

  // Check Bearer JWT
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'api-gateway'
  });
});

// ─── Route-specific rate limits ───────────────────────────────────────────────
app.use('/api/auth', authLimiter);
app.use('/api/payments', paymentLimiter);
app.use('/api/orders', paymentLimiter);
app.use('/api/escrow', paymentLimiter);

// ─── Authentication (applied after route-specific limiters) ───────────────────
app.use(authenticate);

// ─── Proxy Configuration ──────────────────────────────────────────────────────

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

const proxyOptions = {
  target: BACKEND_URL,
  changeOrigin: true,
  logLevel: 'warn',
  on: {
    error: (err, req, res) => {
      console.error('❌ Proxy error:', err.message);
      res.status(502).json({ error: 'Bad gateway', details: err.message });
    },
    proxyReq: (proxyReq, req) => {
      // Forward authenticated user info to downstream service
      if (req.user) {
        proxyReq.setHeader('X-User-Id', req.user.id || req.user.sub || '');
        proxyReq.setHeader('X-User-Role', req.user.role || 'user');
      }
      // Remove sensitive internal headers from client requests
      proxyReq.removeHeader('x-internal-secret');
    }
  }
};

// Proxy all /api/* requests to the backend
app.use('/api', createProxyMiddleware(proxyOptions));

// ─── 404 Fallback ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('❌ Gateway error:', err);
  res.status(500).json({ error: 'Internal gateway error' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`🔒 Rate limiting: global 200/15min, auth 10/15min, payments 30/15min`);
    console.log(`🔗 Proxying to: ${BACKEND_URL}`);
  });
}

module.exports = app;
    