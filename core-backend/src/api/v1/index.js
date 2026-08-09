
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const bookingsRouter = require('./bookings');

const router = express.Router();

// ── Documentazione API Interattiva (Issue #988) ──────────────────────────────
// Serve la documentazione Swagger UI all'endpoint /api/v1/docs
router.use('/docs', swaggerUi.serve);
router.get('/docs', swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Documentazione API Interattiva',
  customCss: `
    .swagger-ui .topbar { background-color: #1a1a2e; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: #e94560; }
    .swagger-ui .scheme-container { background: #16213e; padding: 15px; }
  `,
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    tryItOutEnabled: true,
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2,
    docExpansion: 'list'
  }
}));

// ── Endpoint JSON spec (per uso programmatico) ────────────────────────────────
router.get('/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ── Route versione API ────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  res.json({
    version: '1.0.0',
    status: 'active',
    documentation: '/api/v1/docs',
    endpoints: {
      auth: '/api/v1/auth',
      users: '/api/v1/users',
      bookings: '/api/v1/bookings',
      skills: '/api/v1/skills',
      payments: '/api/v1/payments',
      reviews: '/api/v1/reviews',
      escrow: '/api/v1/escrow',
      admin: '/api/v1/admin'
    }
  });
});

// ── Sub-router prenotazioni ───────────────────────────────────────────────────
router.use('/bookings', bookingsRouter);

module.exports = router;
