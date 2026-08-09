
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./api/v1/swagger');

const app = express();

app.use(cors());
app.use(express.json());

// Documentazione API Interattiva - Issue #988
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'API Documentazione Interattiva',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    tryItOutEnabled: true
  }
}));

// Endpoint per ottenere la spec JSON
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Rotte API v1
try {
  const v1Router = require('./api/v1');
  app.use('/api/v1', v1Router);
} catch (e) {
  console.warn('API v1 router non disponibile:', e.message);
}

// Rotte aggiuntive
try { app.use('/api/v1/bookings', require('./routes/bookings')); } catch(e) {}
try { app.use('/api/v1/skills', require('./routes/skillRoutes')); } catch(e) {}
try { app.use('/api/v1/notifications', require('./routes/notifications')); } catch(e) {}

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Server avviato sulla porta ${PORT}`);
    console.log(`📚 Documentazione API interattiva: http://localhost:${PORT}/api-docs`);
    console.log(`📋 API Spec JSON: http://localhost:${PORT}/api-docs.json`);
  });
}

module.exports = app;
    