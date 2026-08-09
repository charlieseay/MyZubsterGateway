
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

// ---------- SECURITY HEADERS ----------
app.use(helmet());

// ---------- CORS ----------
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));

// ---------- RATE LIMITING ----------

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests from this IP, please try again after 15 minutes.',
    retryAfter: 900
  },
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

// Strict limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts, please try again after 15 minutes.',
    retryAfter: 900
  },
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

// Payment endpoints limiter
const paymentLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many payment requests, please slow down.',
    retryAfter: 60
  },
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

// Slow down repeated requests
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 50,
  delayMs: (hits) => hits * 100,
  maxDelayMs: 2000
});

app.use(globalLimiter);
app.use(speedLimiter);

// ---------- API KEY / JWT AUTHENTICATION ----------

const PUBLIC_PATHS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/health',
  '/status'
];

function isPublicPath(path) {
  return PUBLIC_PATHS.some(p => path.startsWith(p));
}

function authenticateRequest(req, res, next) {
  if (isPublicPath(req.path)) {
    return next();
  }

  // Check API Key header
  const apiKey = req.headers['x-api-key'];
  if (apiKey) {
    const validApiKey = process.env.API_GATEWAY_KEY;
    if (validApiKey && apiKey === validApiKey) {
      req.authMethod = 'api-key';
      return next();
    }
    return res.status(401).json({ error: 'Invalid API key' });
  }

  // Check JWT Bearer token
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Provide a Bearer token or X-API-Key header.' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Malformed authorization header' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    req.authMethod = 'jwt';
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token', code: 'TOKEN_INVALID' });
  }
}

app.use(authenticateRequest);

// ---------- HEALTH CHECK ----------
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

app.get('/status', (req, res) => {
  res.json({
    gateway: 'online',
    rateLimit: {
      global: '200 req / 15 min',
      auth: '20 req / 15 min',
      payments: '10 req / 1 min'
    }
  });
});

// ---------- BACKEND SERVICE TARGETS ----------
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const CORE_BACKEND_URL = process.env.CORE_BACKEND_URL || 'http://localhost:5000';

const proxyOptions = {
  changeOrigin: true,
  on: {
    error: (err, req, res) => {
      console.error('❌ Proxy error:', err.message);
      res.status(502).json({ error: 'Bad Gateway', message: 'Upstream service unavailable' });
    },
    proxyReq: (proxyReq, req) => {
      // Forward user info to backend
      if (req.user) {
        proxyReq.setHeader('X-User-Id', req.user.id || req.user._id || '');
        proxyReq.setHeader('X-User-Role', req.user.role || 'user');
      }
      proxyReq.setHeader('X-Forwarded-By', 'api-gateway');
    }
  }
};

// ---------- ROUTE PROXYING ----------

// Auth routes (with strict rate limiting)
app.use('/api/auth', authLimiter, createProxyMiddleware({
  target: BACKEND_URL,
  ...proxyOptions
}));

// Payment routes (with payment rate limiting)
app.use('/api/payments', paymentLimiter, createProxyMiddleware({
  target: BACKEND_URL,
  ...proxyOptions
}));

app.use('/api/orders', paymentLimiter, createProxyMiddleware({
  target: BACKEND_URL,
  ...proxyOptions
}));

// Core backend routes
app.use('/api/bookings', createProxyMiddleware({
  target: CORE_BACKEND_URL,
  ...proxyOptions
}));

app.use('/api/notifications', createProxyMiddleware({
  target: CORE_BACKEND_URL,
  ...proxyOptions
}));

app.use('/api/fees', createProxyMiddleware({
  target: CORE_BACKEND_URL,
  ...proxyOptions
}));

// General API routes
app.use('/api', createProxyMiddleware({
  target: BACKEND_URL,
  ...proxyOptions
}));

// ---------- 404 HANDLER ----------
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.path });
});

// ---------- ERROR HANDLER ----------
app.use((err, req, res, next) => {
  console.error('❌ Gateway error:', err.message);
  res.status(500).json({ error: 'Internal Gateway Error' });
});

// ---------- START ----------
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`🔒 Rate limiting: enabled`);
    console.log(`🛡️  Authentication: JWT + API Key`);
  });
}

module.exports = app;
    