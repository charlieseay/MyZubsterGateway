
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'changeme_secret';

/**
 * Middleware: verifica JWT Bearer token nell'header Authorization
 * Anti-pattern evitato: NON accettiamo api_key come query param
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization header mancante' });
  }

  // Accetta solo Bearer token nell'header (non query param)
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Formato Authorization non valido. Usa: Bearer <token>' });
  }

  const token = authHeader.split(' ')[1];

  if (!token || token.trim() === '') {
    return res.status(401).json({ error: 'Token mancante' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token scaduto' });
    }
    return res.status(403).json({ error: 'Token non valido' });
  }
}

/**
 * Middleware opzionale: verifica API key nell'header X-API-Key
 * (solo per servizi machine-to-machine, NON come query param)
 */
function authenticateApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({ error: 'X-API-Key header mancante' });
  }

  const validApiKey = process.env.API_KEY;
  if (!validApiKey) {
    return res.status(500).json({ error: 'API key non configurata sul server' });
  }

  if (apiKey !== validApiKey) {
    return res.status(403).json({ error: 'API key non valida' });
  }

  next();
}

/**
 * Middleware flessibile: accetta sia JWT Bearer che X-API-Key
 */
function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const apiKey = req.headers['x-api-key'];

  // Blocca esplicitamente api_key come query param (anti-pattern)
  if (req.query && req.query.api_key) {
    return res.status(400).json({ 
      error: 'api_key come query parameter non è supportato per motivi di sicurezza. Usa Authorization: Bearer <token> o X-API-Key header.' 
    });
  }

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticateToken(req, res, next);
  }

  if (apiKey) {
    return authenticateApiKey(req, res, next);
  }

  return res.status(401).json({ error: 'Autenticazione richiesta. Usa Authorization: Bearer <token> o X-API-Key header.' });
}

module.exports = {
  authenticateToken,
  authenticateApiKey,
  authenticate
};
