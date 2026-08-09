
'use strict';

const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.GATEWAY_PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'changeme-secret';

// --- Security Headers ---
app.use(helmet());
app.use(express.json());

// --- Global Rate Limiter ---
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});
app.use(globalLimiter);

// --- Strict Rate Limiter for Auth endpoints ---
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

// --- API Key / JWT Authentication Middleware ---
function authenticate(req, res, next) {
  // Allow health check without auth
  if (req.path === '/health') return next();

  const authHeader = req.headers['authorization'];
  const apiKey = req.headers['x-api-key'];

  // Support API Key authentication
  if (apiKey) {
    const validApiKeys = (process.env.API_KEYS || '').split(',').filter(Boolean);
    if (validApiKeys.includes(apiKey)) {
      return next();
    }
    return res.status(401).json({ error: 'Invalid API key' });
  }

  // Support JWT Bearer token
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      return next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  }

  return res.status(401).json({ error: 'Authentication required' });
}

// --- Service Registry ---
const services = {
  auth:         process.env.AUTH_SERVICE_URL         || 'http://localhost:3000',
  users:        process.env.USERS_SERVICE_URL        || 'http://localhost:3000',
  payments:     process.env.PAYMENTS_SERVICE_URL     || 'http://localhost:3000',
  orders:       process.env.ORDERS_SERVICE_URL       || 'http://localhost:3000',
  marketplace:  process.env.MARKETPLACE_SERVICE_URL  || 'http://localhost:3000',
  tokens:       process.env.TOKENS_SERVICE_URL       || 'http://localhost:3000',
  scanner:      process.env.SCANNER_SERVICE_URL      || 'http://localhost:3000',
  escrow:       process.env.ESCROW_SERVICE_URL       || 'http://localhost:3000',
  reviews:      process.env.REVIEWS_SERVICE_URL      || 'http://localhost:3000',
  admin:        process.env.ADMIN_SERVICE_URL        || 'http://localhost:3000',
};

// --- Proxy helper ---
function proxyTo(target, pathRewrite) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      error: (err, req, res) => {
        console.error('Proxy error:', err.message);
        res.status(502).json({ error: 'Bad gateway', details: err.message });
      }
    }
  });
}

// --- Health Check (no auth required) ---
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Auth routes (rate limited, no JWT required) ---
app.use('/api/auth', authLimiter, proxyTo(services.auth));

// --- Protected routes ---
app.use('/api/users',       authenticate, proxyTo(services.users));
app.use('/api/payments',    authenticate, proxyTo(services.payments));
app.use('/api/orders',      authenticate, proxyTo(services.orders));
app.use('/api/marketplace', authenticate, proxyTo(services.marketplace));
app.use('/api/tokens',      authenticate, proxyTo(services.tokens));
app.use('/api/scanner',     authenticate, proxyTo(services.scanner));
app.use('/api/escrow',      authenticate, proxyTo(services.escrow));
app.use('/api/reviews',     authenticate, proxyTo(services.reviews));
app.use('/api/admin',       authenticate, proxyTo(services.admin));

// --- 404 handler ---
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// --- Error handler ---
app.use((err, req, res, next) => {
  console.error('Gateway error:', err);
  res.status(500).json({ error: 'Internal gateway error' });
});

// --- Start ---
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
  });
}

module.exports = app;
    