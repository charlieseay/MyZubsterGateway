
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'changeme-secret';

// Security headers
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// ---------- RATE LIMITING ----------

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

// Strict rate limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

// API rate limiter for sensitive endpoints
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'API rate limit exceeded, please slow down.' }
});

// Apply global limiter to all requests
app.use(globalLimiter);

// ---------- AUTHENTICATION MIDDLEWARE ----------

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
    } catch (err) {
      // Token invalid but optional, continue without user
    }
  }
  next();
}

// ---------- LOGGING MIDDLEWARE ----------

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API Gateway] ${req.method} ${req.path} → ${res.statusCode} (${duration}ms) [IP: ${req.ip}]`);
  });
  next();
});

// ---------- HEALTH CHECK ----------

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'api-gateway',
    timestamp: new Date().toISOString()
  });
});

// ---------- BACKEND SERVICE URLS ----------

const MAIN_BACKEND = process.env.MAIN_BACKEND_URL || 'http://localhost:3000';
const CORE_BACKEND = process.env.CORE_BACKEND_URL || 'http://localhost:5000';

// ---------- PROXY CONFIGURATION ----------

const proxyOptions = (target) => ({
  target,
  changeOrigin: true,
  on: {
    error: (err, req, res) => {
      console.error(`[API Gateway] Proxy error: ${err.message}`);
      res.status(502).json({ error: 'Backend service unavailable' });
    }
  }
});

// ---------- ROUTES ----------

// Auth routes - strict rate limiting, no auth required
app.use('/api/auth', authLimiter, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/v1/auth', authLimiter, createProxyMiddleware(proxyOptions(CORE_BACKEND)));

// Public routes - optional auth, standard rate limiting
app.use('/api/marketplace', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/offers', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/skills', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/tokens', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));

// Protected routes - require authentication
app.use('/api/orders', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/payments', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/escrow', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/transactions', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/users', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/reviews', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/reputation', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/requests', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/tari', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));

// Admin routes - require authentication (admin check handled by backend)
app.use('/api/admin', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));

// Core backend routes
app.use('/api/v1/bookings', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(CORE_BACKEND)));
app.use('/api/v1/payments', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(CORE_BACKEND)));
app.use('/api/v1/reviews', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(CORE_BACKEND)));
app.use('/api/v1/skills', apiLimiter, optionalAuth, createProxyMiddleware(proxyOptions(CORE_BACKEND)));
app.use('/api/v1/users', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(CORE_BACKEND)));
app.use('/api/v1/notifications', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(CORE_BACKEND)));
app.use('/api/v1/fees', apiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(CORE_BACKEND)));

// Scanner/OSINT routes - require authentication and stricter rate limiting
const scannerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Scanner rate limit exceeded. Maximum 10 scans per hour.' }
});

app.use('/api/scanner', scannerLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));
app.use('/api/osint', scannerLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));

// AI routes - rate limited to prevent abuse
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI API rate limit exceeded.' }
});

app.use('/api/ai', aiLimiter, authenticateToken, createProxyMiddleware(proxyOptions(MAIN_BACKEND)));

// ---------- 404 HANDLER ----------

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found in API Gateway' });
});

// ---------- ERROR HANDLER ----------

app.use((err, req, res, next) => {
  console.error('[API Gateway] Unhandled error:', err);
  res.status(500).json({ error: 'Internal gateway error' });
});

// ---------- START SERVER ----------

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`🔒 Rate limiting enabled`);
    console.log(`🛡️  Authentication middleware active`);
    console.log(`📡 Main backend: ${MAIN_BACKEND}`);
    console.log(`📡 Core backend: ${CORE_BACKEND}`);
  });
}

module.exports = app;
