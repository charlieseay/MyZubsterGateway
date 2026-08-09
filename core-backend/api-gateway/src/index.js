
/**
 * API Gateway with Rate Limiting
 * Fixes issue #998 - API Gateway e Rate Limiting
 * Addresses security audit findings: public APIs without authentication, no rate limiting
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const helmet = require('helmet');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 8080;
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const JWT_SECRET = process.env.JWT_SECRET || 'changeme-secret';

// ─── Security Headers ────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  credentials: true
}));

app.use(express.json());

// ─── Rate Limiters ───────────────────────────────────────────────────────────

/**
 * Global rate limiter: 200 requests per 15 minutes per IP
 */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests from this IP, please try again after 15 minutes.',
    retryAfter: '15 minutes'
  },
  handler: (req, res, next, options) => {
    console.warn(`[RateLimit] Global limit exceeded: ${req.ip} -> ${req.path}`);
    res.status(429).json(options.message);
  }
});

/**
 * Auth endpoints rate limiter: 10 requests per 15 minutes (brute-force protection)
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts, please try again after 15 minutes.',
    retryAfter: '15 minutes'
  },
  handler: (req, res, next, options) => {
    console.warn(`[RateLimit] Auth limit exceeded: ${req.ip} -> ${req.path}`);
    res.status(429).json(options.message);
  }
});

/**
 * Payment endpoints rate limiter: 20 requests per 15 minutes
 */
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many payment requests, please slow down.',
    retryAfter: '15 minutes'
  }
});

/**
 * Scanner/OSINT endpoints rate limiter: 5 requests per hour (resource-intensive)
 */
const scannerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Scanner rate limit exceeded. Maximum 5 scans per hour.',
    retryAfter: '1 hour'
  }
});

/**
 * Speed limiter: progressively slow down repeated requests
 */
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 50,
  delayMs: (hits) => hits * 100,
  maxDelayMs: 2000
});

// ─── API Key / JWT Authentication Middleware ──────────────────────────────────

const PUBLIC_ROUTES = [
  { path: '/api/auth/login', method: 'POST' },
  { path: '/api/auth/register', method: 'POST' },
  { path: '/api/auth/refresh', method: 'POST' },
  { path: '/health', method: 'GET' },
  { path: '/api/marketplace', method: 'GET' },
  { path: '/api/tokens', method: 'GET' },
  { path: '/api/offers', method: 'GET' }
];

function isPublicRoute(req) {
  return PUBLIC_ROUTES.some(route => {
    const pathMatch = req.path.startsWith(route.path);
    const methodMatch = route.method === req.method || route.method === 'GET';
    return pathMatch && methodMatch;
  });
}

function authenticateRequest(req, res, next) {
  // Skip auth for public routes
  if (isPublicRoute(req)) {
    return next();
  }

  // Check for API Key first
  const apiKey = req.headers['x-api-key'];
  if (apiKey) {
    const validApiKeys = (process.env.VALID_API_KEYS || '').split(',').filter(Boolean);
    if (validApiKeys.includes(apiKey)) {
      req.authMethod = 'api-key';
      return next();
    }
    return res.status(401).json({ error: 'Invalid API key' });
  }

  // Check for JWT Bearer token
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required. Provide a valid Bearer token or API key.',
      hint: 'Use Authorization: Bearer <token> or X-API-Key: <key>'
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    req.authMethod = 'jwt';
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired. Please refresh your token.' });
    }
    return res.status(401).json({ error: 'Invalid token.' });
  }
}

// ─── Request Logging ──────────────────────────────────────────────────────────

function requestLogger(req, res, next) {
  const start = Date.now();
  const { method, path: reqPath, ip } = req;
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    const level = statusCode >= 500 ? 'ERROR' : statusCode >= 400 ? 'WARN' : 'INFO';
    console.log(`[${level}] ${method} ${reqPath} ${statusCode} ${duration}ms - ${ip}`);
  });
  
  next();
}

// ─── Apply Global Middleware ──────────────────────────────────────────────────

app.use(requestLogger);
app.use(globalLimiter);
app.use(speedLimiter);

// ─── Health Check (no auth, no rate limit beyond global) ─────────────────────

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    gateway: 'api-gateway',
    version: '1.0.0'
  });
});

// ─── Route-Specific Rate Limiting ────────────────────────────────────────────

// Auth routes - strict rate limiting
app.use('/api/auth', authLimiter);

// Payment routes - moderate rate limiting
app.use('/api/payments', paymentLimiter);
app.use('/api/orders', paymentLimiter);
app.use('/api/escrow', paymentLimiter);

// Scanner/OSINT routes - very strict rate limiting
app.use('/api/scanner', scannerLimiter);
app.use('/api/osint', scannerLimiter);

// ─── Authentication for all API routes ───────────────────────────────────────

app.use('/api', authenticateRequest);

// ─── Admin routes - require admin role ───────────────────────────────────────

app.use('/api/admin', (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!req.user.isAdmin && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
});

// ─── Proxy to Backend ────────────────────────────────────────────────────────

const proxyOptions = {
  target: BACKEND_URL,
  changeOrigin: true,
  on: {
    error: (err, req, res) => {
      console.error('[Proxy Error]', err.message);
      res.status(502).json({
        error: 'Backend service unavailable',
        message: 'The API backend is currently unreachable. Please try again later.'
      });
    },
    proxyReq: (proxyReq, req) => {
      // Forward user info to backend
      if (req.user) {
        proxyReq.setHeader('X-User-Id', req.user.id || req.user._id || '');
        proxyReq.setHeader('X-User-Role', req.user.role || 'user');
        proxyReq.setHeader('X-Auth-Method', req.authMethod || 'none');
      }
      // Remove sensitive headers before forwarding
      proxyReq.removeHeader('X-API-Key');
    }
  }
};

app.use('/api', createProxyMiddleware(proxyOptions));

// ─── 404 Handler ─────────────────────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// ─── Error Handler ────────────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('[Gateway Error]', err.message, err.stack);
  res.status(500).json({
    error: 'Internal gateway error',
    message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`📡 Proxying to backend: ${BACKEND_URL}`);
    console.log(`🔒 Authentication: JWT + API Key`);
    console.log(`⏱️  Rate limiting: enabled`);
  });
}

module.exports = app;
    