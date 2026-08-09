
const express = require('express');
const router = express.Router();
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

// =====================================================
// DOCUMENTAZIONE API INTERATTIVA - Issue #988
// Serve la documentazione Swagger/OpenAPI interattiva
// =====================================================

// Opzioni personalizzate per Swagger UI
const swaggerUiOptions = {
  customCss: `
    .swagger-ui .topbar { background-color: #1a1a2e; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: #e94560; }
    .swagger-ui .info { margin: 20px 0; }
    .swagger-ui .scheme-container { background: #16213e; padding: 15px; }
  `,
  customSiteTitle: 'API Documentazione Interattiva',
  customfavIcon: '/favicon.ico',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    tryItOutEnabled: true,
    requestSnippetsEnabled: true,
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2,
    docExpansion: 'list',
    tagsSorter: 'alpha',
    operationsSorter: 'alpha'
  }
};

// Route per la documentazione interattiva
router.use('/docs', swaggerUi.serve);
router.get('/docs', swaggerUi.setup(swaggerSpec, swaggerUiOptions));

// Route per ottenere la specifica OpenAPI in formato JSON
router.get('/docs/spec', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.send(swaggerSpec);
});

// Route per ottenere la specifica OpenAPI in formato YAML
router.get('/docs/spec.yaml', (req, res) => {
  try {
    const yaml = require('js-yaml');
    res.setHeader('Content-Type', 'text/yaml');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(yaml.dump(swaggerSpec));
  } catch (e) {
    // Fallback se js-yaml non è disponibile