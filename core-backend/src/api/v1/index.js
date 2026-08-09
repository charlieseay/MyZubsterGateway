
const express = require('express');
const router = express.Router();
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

// Serve Swagger UI per documentazione interattiva
router.use('/docs', swaggerUi.serve);
router.get('/docs', swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'API Documentazione Interattiva',
  customCss: `
    .swagger-ui .topbar { background-color: #1a1a2e; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: #e94560; }
    .swagger-ui .scheme-container { background-color: #16213e; padding: 15px; }
  `,
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    tryItOutEnabled: true,
    docExpansion: 'list',
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2
  }
}));

// Endpoint per ottenere la specifica OpenAPI in formato JSON
router.get('/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Endpoint per ottenere la specifica OpenAPI in formato YAML
router.get('/docs.yaml', (req, res) => {
  try {
    const yaml = require('js-yaml');
    res.setHeader('Content-Type', 'text/yaml');
    res.send(yaml.dump(swaggerSpec));
  } catch (e) {
    // Fallback se js-yaml non è disponibile
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  }
});

// Health check API v1
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    docs: '/api/v1/docs'
  });
});

module.exports = router;
