
'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'changeme-secret';

// ── Security headers ──────────────────────────────────────────────────────────
app.use(helmet());

// ── CORS ─────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// ── Global rate limiter ───────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

// ── Strict rate limiter for auth endpoints ────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

// ── Per-user rate limiter (for authenticated routes) ──────────────────────────
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  keyGenerator: (req) => {
    // Use user ID if authenticated, otherwise IP
    return req.user ? req.user.id : req.ip;
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Max 60 requests per minute.' }
});

app.use(globalLimiter);

// ── JWT Authentication middleware ─────────────────────────────────────────────
function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ── Optional auth (attaches user if token present, but doesn't block) ─────────
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (_) {
      // ignore invalid tokens for optional auth
    }
  }
  next();
}

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Backend service URLs ──────────────────────────────────────────────────────
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const CORE_BACKEND_URL = process.env.CORE_BACKEND_URL || 'http://localhost:3001';

// ── Proxy helper ──────────────────────────────────────────────────────────────
function createProxy(target, pathRewrite) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      error: (err, req, res) => {
        console.error('Proxy error:', err.message);
        res.status(502).json({ error: 'Bad Gateway', message: err.message });
      }
    }
  });
}

// ── Public routes (rate limited but no auth required) ─────────────────────────
app.use('/api/auth', authLimiter, createProxy(BACKEND_URL, { '^/api/auth': '/auth' }));
app.use('/api/public', optionalAuth, apiLimiter, createProxy(BACKEND_URL, { '^/api/public': '' }));

// ── Protected routes (require authentication + rate limiting) ─────────────────
app.use('/api/users',        authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/users': '/users' }));
app.use('/api/orders',       authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/orders': '/orders' }));
app.use('/api/payments',     authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/payments': '/payments' }));
app.use('/api/tokens',       authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/tokens': '/tokens' }));
app.use('/api/marketplace',  authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/marketplace': '/marketplace' }));
app.use('/api/escrow',       authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/escrow': '/escrow' }));
app.use('/api/offers',       authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/offers': '/offers' }));
app.use('/api/requests',     authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/requests': '/requests' }));
app.use('/api/reviews',      authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/reviews': '/reviews' }));
app.use('/api/reputation',   authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/reputation': '/reputation' }));
app.use('/api/transactions', authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/transactions': '/transactions' }));
app.use('/api/tari',         authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/tari': '/tari' }));
app.use('/api/skills',       authenticate, apiLimiter, createProxy(BACKEND_URL, { '^/api/skills': '/skills' }));

// ── Admin routes (require authentication) ─────────────────────────────────────
const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Admin rate limit exceeded.' }
});

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: admin access required' });
  }
  next();
}

app.use('/api/admin', authenticate, requireAdmin, adminLimiter,
  createProxy(BACKEND_URL, { '^/api/admin': '/admin' }));

// ── Scanner / OSINT routes (admin only, strict rate limit) ────────────────────
const scannerLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Scanner rate limit exceeded.' }
});

app.use('/api/scanner', authenticate, requireAdmin, scannerLimiter,
  createProxy(BACKEND_URL, { '^/api/scanner': '/scanner' }));

app.use('/api/osint', authenticate, requireAdmin, scannerLimiter,
  createProxy(BACKEND_URL, { '^/api/osint': '/osint' }));

// ── AI routes ─────────────────────────────────────────────────────────────────
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI rate limit exceeded. Max 15 requests per minute.' }
});

app.use('/api/ai', authenticate, aiLimiter,
  createProxy(BACKEND_URL, { '^/api/ai': '/ai' }));

// ── Core-backend routes ───────────────────────────────────────────────────────
app.use('/core/bookings',      authenticate, apiLimiter, createProxy(CORE_BACKEND_URL, { '^/core/bookings': '/bookings' }));
app.use('/core/payments',      authenticate, apiLimiter, createProxy(CORE_BACKEND_URL, { '^/core/payments': '/payments' }));
app.use('/core/notifications', authenticate, apiLimiter, createProxy(CORE_BACKEND_URL, { '^/core/notifications': '/notifications' }));

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Gateway error:', err);
  res.status(500).json({ error: 'Internal Gateway Error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`   Backend:      ${BACKEND_URL}`);
    console.log(`   Core-Backend: ${CORE_BACKEND_URL}`);
  });
}

module.exports = app;
    