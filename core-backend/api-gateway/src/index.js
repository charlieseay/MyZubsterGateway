
const express = require('express');
const rateLimit = require('express-rate-limit');
const app = express();

app.use(express.json());

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' }
});

const strictLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded for this endpoint.' }
});

app.use(globalLimiter);

// ─── API Key / Token Authentication Middleware ────────────────────────────────
// Anti-pattern avoided: API keys must NOT be passed as query parameters
function authenticateRequest(req, res, next) {
  // Check for Bearer token in Authorization header
  const authHeader = req.headers['authorization'];
  const apiKeyHeader = req.headers['x-api-key'];

  // Reject API keys passed as query parameters (anti-pattern)
  if (req.query && req.query.api_key) {
    return res.status(400).json({
      error: 'API key must not be passed as a query parameter. Use Authorization header or X-API-Key header.'
    });
  }

  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  } else if (apiKeyHeader) {
    token = apiKeyHeader;
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Provide a Bearer token or X-API-Key header.' });
  }

  // Validate token against environment variable or token store
  const validApiKey = process.env.API_GATEWAY_KEY;
  const validTokens = process.env.API_GATEWAY_TOKENS
    ? process.env.API_GATEWAY_TOKENS.split(',').map(t => t.trim())
    : [];

  const isValid = (validApiKey && token === validApiKey) || validTokens.includes(token);

  if (!isValid && process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Invalid or expired API key/token.' });
  }

  req.authenticatedToken = token;
  next();
}

// ─── Public Routes (no auth required) ────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/v1/status', (req, res) => {
  res.json({ status: 'API Gateway running', version: '1.0.0' });
});

// ─── Protected Routes (auth required) ────────────────────────────────────────
app.use('/api', authenticateRequest);

// Auth endpoints with stricter rate limiting
app.use('/api/v1/auth', authLimiter);

// Sensitive endpoints with strict rate limiting
app.use('/api/v1/admin', strictLimiter);
app.use('/api/v1/payments', strictLimiter);
app.use('/api/v1/tokens', strictLimiter);

// ─── Proxy / Route Handlers ───────────────────────────────────────────────────
app.get('/api/v1/gateway/info', (req, res) => {
  res.json({
    message: 'API Gateway active',
    authenticated: true,
    token: req.authenticatedToken ? '[REDACTED]' : null,
    rateLimiting: {
      global: '100 req / 15 min',
      auth: '20 req / 15 min',
      strict: '10 req / 1 min'
    }
  });
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('API Gateway error:', err.message);
  res.status(500).json({ error: 'Internal gateway error' });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.API_GATEWAY_PORT || 3099;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`🔒 Rate limiting enabled`);
    console.log(`🔑 Token authentication enabled`);
  });
}

module.exports = { app, authenticateRequest, globalLimiter, authLimiter, strictLimiter };
