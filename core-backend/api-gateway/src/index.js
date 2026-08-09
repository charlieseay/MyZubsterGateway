
/**
 * API Gateway with Rate Limiting
 * Fixes issue #998 - API Gateway & Rate Limiting
 * Addresses security audit findings: public APIs without auth, no rate limiting
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 4000;
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';

// ─── Security Headers ────────────────────────────────────────────────────────
app.use(helmet());
app.use(express.json());

// ─── Rate Limiters ───────────────────────────────────────────────────────────

/**
 * Global rate limiter - applies to all routes
 */
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests from this IP, please try again after 15 minutes.',
    retryAfter: 15 * 60
  },
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

/**
 * Strict limiter for auth endpoints
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many authentication attempts, please try again after 15 minutes.',
    retryAfter: 15 * 60
  },
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

/**
 * API limiter for general API endpoints
 */
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'API rate limit exceeded, please slow down.',
    retryAfter: 60
  },
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

/**
 * Scanner/OSINT limiter - very strict due to resource intensity
 */
const scannerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Scanner rate limit exceeded. Maximum 10 scans per hour.',
    retryAfter: 60 * 60
  },
  handler: (req, res, next, options) => {
    res.status(429).json(options.message);
  }
});

// ─── JWT Authentication Middleware ───────────────────────────────────────────

const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'changeme-use-env-var';

/**
 * Validate JWT token from Authorization header
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Provide a valid Bearer token.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired. Please log in again.' });
    }
    return res.status(403).json({ error: 'Invalid token.' });
  }
}

/**
 * Optional auth - attaches user if token present, but doesn't block
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      // Token invalid but optional - continue without user
      req.user = null;
    }
  }
  next();
}

// ─── Request Logging Middleware ──────────────────────────────────────────────

function requestLogger(req, res, next) {
  const start = Date.now();
  const { method, originalUrl, ip } = req;
  res.on('finish', () => {
    const duration = Date.now() - start;
    const userId = req.user ? req.user.id || req.user.userId || 'authenticated' : 'anonymous';
    console.log(`[API-GW] ${method} ${originalUrl} - ${res.statusCode} - ${duration}ms - IP:${ip} - User:${userId}`);
  });
  next();
}

app.use(requestLogger);

// ─── Apply Global Rate Limiter ────────────────────────────────────────────────
app.use(globalLimiter);

// ─── Health Check (no auth required) ─────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    gateway: 'API Gateway v1.0',
    timestamp: new Date().toISOString()
  });
});

// ─── Proxy Configuration ──────────────────────────────────────────────────────

const proxyOptions = {
  target: BACKEND_URL,
  changeOrigin: true,
  on: {
    error: (err, req, res) => {
      console.error('[API-GW] Proxy error:', err.message);
      res.status(502).json({ error: 'Backend service unavailable.' });
    },
    proxyReq: (proxyReq, req) => {
      // Forward user info to backend
      if (req.user) {
        proxyReq.setHeader('X-User-Id', req.user.id || req.user.userId || '');
        proxyReq.setHeader('X-User-Role', req.user.role || 'user');
      }
      proxyReq.setHeader('X-Forwarded-By', 'api-gateway');
    }
  }
};

// ─── Route Definitions ────────────────────────────────────────────────────────

// Auth routes - strict rate limiting, no prior auth required
app.use('/api/auth', authLimiter, createProxyMiddleware(proxyOptions));

// Scanner & OSINT routes - require auth + very strict rate limiting
app.use('/api/scanner', scannerLimiter, authenticateToken, createProxyMiddleware(proxyOptions));
app.use('/api/osint', scannerLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// Admin routes - require auth
app.use('/api/admin', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// Payment routes - require auth
app.use('/api/payments', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));
app.use('/api/orders', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));
app.use('/api/escrow', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));
app.use('/api/transactions', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// Token routes - require auth
app.use('/api/tokens', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// User routes - require auth
app.use('/api/users', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// Marketplace, offers, requests - optional auth with rate limiting
app.use('/api/marketplace', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions));
app.use('/api/offers', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions));
app.use('/api/requests', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions));

// Reviews, reputation, skills - optional auth
app.use('/api/reviews', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions));
app.use('/api/reputation', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions));
app.use('/api/skills', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions));

// Tari/blockchain routes - require auth
app.use('/api/tari', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// AI routes - require auth + standard rate limit
app.use('/api/ai', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// Onion routes - require auth
app.use('/api/onion', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// Catch-all proxy for any unmatched routes - apply auth
app.use('/api', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions));

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found in API Gateway.' });
});

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[API-GW] Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal gateway error.' });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`🔒 Rate limiting enabled`);
    console.log(`🔑 JWT authentication enabled`);
    console.log(`🔗 Proxying to: ${BACKEND_URL}`);
  });
}

module.exports = app;
    