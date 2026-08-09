
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./api/v1/swagger');

const app = express();

app.use(cors());
app.use(express.json());

// Documentazione API Interattiva - accessibile su /api-docs
// Autenticazione: usa Authorization: Bearer <token> (NON api_key nei query params)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'API Documentazione Interattiva',
  customCss: '.swagger-ui .topbar { display: none }',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    tryItOutEnabled: true,
  },
}));

// Endpoint per ottenere la spec OpenAPI in formato JSON
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Importa le routes esistenti se disponibili
try {
  const apiV1Router = require('./api/v1/index');
  app.use('/api/v1', apiV1Router);
} catch (e) {
  // routes non ancora configurate
}

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`✅ Server avviato su porta ${PORT}`);
    console.log(`📚 Documentazione API disponibile su http://localhost:${PORT}/api-docs`);
    console.log(`🔐 Autenticazione: usa header Authorization: Bearer <token>`);
  });
}

module.exports = app;
