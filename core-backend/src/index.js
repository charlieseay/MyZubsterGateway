
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./api/v1/swagger');

const app = express();

app.use(cors());
app.use(express.json());

// Documentazione API Interattiva
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'API Documentazione Interattiva',
  customCss: '.swagger-ui .topbar { display: none }',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    showCommonExtensions: true
  }
}));

// Endpoint per ottenere la specifica OpenAPI in formato JSON
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Endpoint per ottenere la specifica OpenAPI in formato YAML
app.get('/api-docs.yaml', (req, res) => {
  try {
    const yaml = require('js-yaml');
    res.setHeader('Content-Type', 'text/yaml');
    res.send(yaml.dump(swaggerSpec));
  } catch (e) {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  }
});

// Route di health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Importa le routes esistenti se disponibili
try {
  const bookingsRouter = require('./routes/bookings');
  app.use('/api/bookings', bookingsRouter);
} catch (e) { /* route non disponibile */ }

try {
  const adminRouter = require('./routes/admin');
  app.use('/api/admin', adminRouter);
} catch (e) { /* route non disponibile */ }

try {
  const escrowRouter = require('./routes/escrow');
  app.use('/api/escrow', escrowRouter);
} catch (e) { /* route non disponibile */ }

try {
  const skillRoutes = require('./routes/skillRoutes');
  app.use('/api/skills', skillRoutes);
} catch (e) { /* route non disponibile */ }

try {
  const quoteRoutes = require('./routes/quoteRoutes');
  app.use('/api/quotes', quoteRoutes);
} catch (e) { /* route non disponibile */ }

try {
  const paymentRoutes = require('./payment/routes');
  app.use('/api/payments', paymentRoutes);
} catch (e) { /* route non disponibile */ }

try {
  const reviewRoutes = require('./reviews/routes');
  app.use('/api/reviews', reviewRoutes);
} catch (e) { /* route non disponibile */ }

const PORT = process.env.PORT || 3001;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Server avviato sulla porta ${PORT}`);
    console.log(`📚 Documentazione API disponibile su http://localhost:${PORT}/api-docs`);
    console.log(`📄 Specifica OpenAPI JSON: http://localhost:${PORT}/api-docs.json`);
  });
}

module.exports = app;
