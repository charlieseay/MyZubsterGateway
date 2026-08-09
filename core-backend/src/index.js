
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./api/v1/swagger');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================================
// DOCUMENTAZIONE API INTERATTIVA - Issue #988
// ============================================================
// Swagger UI disponibile su /api/docs
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  explorer: true,
  customCss: `
    .swagger-ui .topbar { background-color: #1a1a2e; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: #e94560; }
  `,
  customSiteTitle: 'API Documentazione Interattiva',
  customfavIcon: '/favicon.ico',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
    tryItOutEnabled: true,
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2
  }
}));

// Endpoint per ottenere la spec JSON (utile per client generatori)
app.get('/api/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Redirect da /docs a /api/docs
app.get('/docs', (req, res) => {
  res.redirect('/api/docs');
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    docs: '/api/docs'
  });
});

// Carica le routes se disponibili
try {
  const bookingsRouter = require('./routes/bookings');
  app.use('/api/v1/bookings', bookingsRouter);
} catch (e) {
  // route non disponibile
}

try {
  const authRouter = require('./routes/auth');
  app.use('/api/v1/auth', authRouter);
} catch (e) {
  // route non disponibile
}

try {
  const skillsRouter = require('./routes/skills');
  app.use('/api/v1/skills', skillsRouter);
} catch (e) {
  // route non disponibile
}

try {
  const reviewsRouter = require('./routes/reviews');
  app.use('/api/v1/reviews', reviewsRouter);
} catch (e) {
  // route non disponibile
}

try {
  const usersRouter = require('./routes/users');
  app.use('/api/v1/users', usersRouter);
} catch (e) {
  // route non disponibile
}

try {
  const paymentsRouter = require('./routes/payments');
  app.use('/api/v1/payments', paymentsRouter);
} catch (e) {
  // route non disponibile
}

try {
  const escrowRouter = require('./routes/escrow');
  app.use('/api/v1/escrow', escrowRouter);
} catch (e) {
  // route non disponibile
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Endpoint non trovato',
    docs: '/api/docs'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Errore server:', err.message);
  res.status(err.status || 500).json({ 
    error: err.message || 'Errore interno del server' 
  });
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Server in ascolto su porta ${PORT}`);
    console.log(`📚 Documentazione API interattiva: http://localhost:${PORT}/api/docs`);
    console.log(`📋 Spec JSON: http://localhost:${PORT}/api/docs.json`);
  });
}

module.exports = app;
