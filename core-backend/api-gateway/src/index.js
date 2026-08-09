
'use strict';

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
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
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

app.use(express.json());

// ─── Global Rate Limiter ──────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});
app.use(globalLimiter);

// ─── Strict Rate Limiter (auth endpoints) ────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

// ─── API Rate Limiter (sensitive endpoints) ──────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'API rate limit exceeded, please slow down.' }
});

// ─── JWT Authentication Middleware ───────────────────────────────────────────
function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

// ─── Optional Auth (attach user if token present, but don't block) ───────────
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (_) {
      // ignore invalid token for optional auth
    }
  }
  next();
}

// ─── Upstream Service URLs ───────────────────────────────────────────────────
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';
const CORE_BACKEND_URL = process.env.CORE_BACKEND_URL || 'http://localhost:5000';

// ─── Proxy Options Factory ────────────────────────────────────────────────────
function makeProxy(target, pathRewrite) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      error: (err, req, res) => {
        console.error('Proxy error:', err.message);
        res.status(502).json({ error: 'Bad gateway – upstream service unavailable.' });
      }
    }
  });
}

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Public Routes (rate-limited, no auth required) ──────────────────────────
app.use('/api/auth', authLimiter, makeProxy(BACKEND_URL, { '^/api/auth': '/auth' }));
app.use('/api/public', apiLimiter, optionalAuth, makeProxy(BACKEND_URL, { '^/api/public': '' }));

// ─── Protected Routes (auth required + rate limiting) ────────────────────────
app.use('/api/users',        apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/users': '/users' }));
app.use('/api/orders',       apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/orders': '/orders' }));
app.use('/api/payments',     apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/payments': '/payments' }));
app.use('/api/tokens',       apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/tokens': '/tokens' }));
app.use('/api/escrow',       apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/escrow': '/escrow' }));
app.use('/api/marketplace',  apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/marketplace': '/marketplace' }));
app.use('/api/reputation',   apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/reputation': '/reputation' }));
app.use('/api/reviews',      apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/reviews': '/reviews' }));
app.use('/api/skills',       apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/skills': '/skills' }));
app.use('/api/transactions',  apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/transactions': '/transactions' }));
app.use('/api/offers',       apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/offers': '/offers' }));
app.use('/api/requests',     apiLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/requests': '/requests' }));

// ─── Scanner / OSINT (admin-only rate limiting) ──────────────────────────────
const scannerLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Scanner rate limit exceeded.' }
});
app.use('/api/scanner', scannerLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/scanner': '/scanner' }));
app.use('/api/osint',   scannerLimiter, authenticate, makeProxy(BACKEND_URL, { '^/api/osint': '/osint' }));

// ─── Core Backend Routes ──────────────────────────────────────────────────────
app.use('/core/bookings',      apiLimiter, authenticate, makeProxy(CORE_BACKEND_URL, { '^/core/bookings': '/bookings' }));
app.use('/core/notifications', apiLimiter, authenticate, makeProxy(CORE_BACKEND_URL, { '^/core/notifications': '/notifications' }));
app.use('/core/fees',          apiLimiter, authenticate, makeProxy(CORE_BACKEND_URL, { '^/core/fees': '/fees' }));

// ─── 404 Fallback ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ─── Start ───────────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`   → Backend:      ${BACKEND_URL}`);
    console.log(`   → Core Backend: ${CORE_BACKEND_URL}`);
  });
}

module.exports = app;
    