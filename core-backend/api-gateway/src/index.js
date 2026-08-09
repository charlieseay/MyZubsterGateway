
'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const helmet = require('helmet');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'changeme-secret';

// ─── Security Headers ────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',')
    : ['http://localhost:3000'],
  credentials: true,
}));

app.use(express.json());

// ─── Rate Limiters ───────────────────────────────────────────────────────────

/** Global limiter – applies to ALL routes */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

/** Auth endpoints – stricter to prevent brute-force */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' },
  skipSuccessfulRequests: true,
});

/** Payment endpoints – very strict */
const paymentLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Payment rate limit exceeded.' },
});

/** Scanner / OSINT endpoints – expensive operations */
const scannerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Scanner rate limit exceeded. Please wait before running another scan.' },
});

/** AI endpoints */
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI request rate limit exceeded.' },
});

/** Speed limiter – gradually slows responses under load */
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 100,
  delayMs: (used, req) => {
    const delayAfter = req.slowDown.limit;
    return (used - delayAfter) * 200;
  },
});

app.use(globalLimiter);
app.use(speedLimiter);

// ─── JWT Authentication Middleware ───────────────────────────────────────────

/**
 * Verifies the Bearer token from the Authorization header.
 * Attaches decoded payload to req.user on success.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
  }
  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

/**
 * Admin-only guard – must be used AFTER authenticate().
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

// ─── Health Check (public, no auth) ─────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Upstream Service Targets ─────────────────────────────────────────────────
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';
const CORE_BACKEND_URL = process.env.CORE_BACKEND_URL || 'http://localhost:3002';

// ─── Proxy Helper ─────────────────────────────────────────────────────────────
function proxy(target, pathRewrite) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      error: (err, req, res) => {
        console.error('Proxy error:', err.message);
        res.status(502).json({ error: 'Bad gateway – upstream service unavailable.' });
      },
    },
  });
}

// ─── Route Definitions ────────────────────────────────────────────────────────

// Public auth routes (rate-limited, no JWT required)
app.use('/api/auth', authLimiter, proxy(BACKEND_URL));

// Protected routes – require valid JWT
app.use('/api/payments',   authenticate, paymentLimiter, proxy(BACKEND_URL));
app.use('/api/orders',     authenticate, proxy(BACKEND_URL));
app.use('/api/tokens',     authenticate, proxy(BACKEND_URL));
app.use('/api/escrow',     authenticate, proxy(BACKEND_URL));
app.use('/api/users',      authenticate, proxy(BACKEND_URL));
app.use('/api/offers',     authenticate, proxy(BACKEND_URL));
app.use('/api/requests',   authenticate, proxy(BACKEND_URL));
app.use('/api/reviews',    authenticate, proxy(BACKEND_URL));
app.use('/api/reputation', authenticate, proxy(BACKEND_URL));
app.use('/api/transactions', authenticate, proxy(BACKEND_URL));
app.use('/api/marketplace', authenticate, proxy(BACKEND_URL));
app.use('/api/tari',       authenticate, proxy(BACKEND_URL));

// Scanner & OSINT – auth + strict rate limit (expensive operations)
app.use('/api/scanner',    authenticate, scannerLimiter, proxy(BACKEND_URL));
app.use('/api/osint',      authenticate, scannerLimiter, proxy(BACKEND_URL));
app.use('/api/onion',      authenticate, scannerLimiter, proxy(BACKEND_URL));

// AI endpoints
app.use('/api/ai',         authenticate, aiLimiter, proxy(BACKEND_URL));

// Skills – public read, auth for write (handled downstream)
app.use('/api/skills',     proxy(BACKEND_URL));

// Admin routes – auth + admin role check
app.use('/api/admin',      authenticate, requireAdmin, proxy(BACKEND_URL));

// Core-backend routes
app.use('/core/payments',  authenticate, paymentLimiter, proxy(CORE_BACKEND_URL, { '^/core': '' }));
app.use('/core/bookings',  authenticate, proxy(CORE_BACKEND_URL, { '^/core': '' }));
app.use('/core/reviews',   authenticate, proxy(CORE_BACKEND_URL, { '^/core': '' }));
app.use('/core/skills',    proxy(CORE_BACKEND_URL, { '^/core': '' }));
app.use('/core/users',     authenticate, proxy(CORE_BACKEND_URL, { '^/core': '' }));
app.use('/core/auth',      authLimiter,  proxy(CORE_BACKEND_URL, { '^/core': '' }));
app.use('/core/admin',     authenticate, requireAdmin, proxy(CORE_BACKEND_URL, { '^/core': '' }));

// ─── 404 Fallback ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('API Gateway error:', err);
  res.status(500).json({ error: 'Internal gateway error.' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`   Backend:      ${BACKEND_URL}`);
    console.log(`   Core-Backend: ${CORE_BACKEND_URL}`);
  });
}

module.exports = app;
