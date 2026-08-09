
const jwt = require('jsonwebtoken');

/**
 * Authentication middleware - validates Bearer token from Authorization header
 * Anti-pattern avoided: API keys must NOT be passed as query parameters (e.g., ?api_key=...)
 * Correct pattern: Authorization: Bearer <token>
 */
const authenticate = (req, res, next) => {
  try {
    // Check Authorization header only - NOT query params (per API Security Checklist)
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    
    if (!authHeader) {
      return res.status(401).json({ error: 'Authentication required. Provide Authorization: Bearer <token> header.' });
    }

    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Invalid authentication format. Use: Authorization: Bearer <token>' });
    }

    const token = authHeader.slice(7);
    if (!token || token.trim() === '') {
      return res.status(401).json({ error: 'Token is missing or empty.' });
    }

    // Reject API key in query string (anti-pattern from checklist)
    if (req.query && (req.query.api_key || req.query.apikey || req.query.token || req.query.access_token)) {
      return res.status(400).json({ 
        error: 'Security violation: API keys/tokens must not be passed as query parameters. Use Authorization header instead.' 
      });
    }

    const secret = process.env.JWT_SECRET || 'default_secret';
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token has expired.' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token.' });
    }
    return res.status(401).json({ error: 'Authentication failed.' });
  }
};

/**
 * Optional authentication - sets req.user if token present, but doesn't block
 */
const optionalAuthenticate = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      if (token && token.trim() !== '') {
        const secret = process.env.JWT_SECRET || 'default_secret';
        req.user = jwt.verify(token, secret);
      }
    }
    next();
  } catch (error) {
    // Optional auth - continue even if token is invalid
    next();
  }
};

module.exports = authenticate;
module.exports.authenticate = authenticate;
module.exports.optionalAuthenticate = optionalAuthenticate;
    