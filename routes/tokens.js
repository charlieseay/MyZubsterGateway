
const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens
} = require('../services/tokenService');

// Public endpoint - list active tokens
router.get('/', async (req, res) => {
  try {
    // Reject api_key in query string (API Security Checklist anti-pattern)
    if (req.query.api_key || req.query.apikey || req.query.token || req.query.access_token) {
      return res.status(400).json({ 
        error: 'Security violation: credentials must not be passed as query parameters.' 
      });
    }
    const tokens = await getActiveTokens();
    res.json(tokens);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Public endpoint - get token by ID
router.get('/:id', async (req, res) => {
  try {
    const token = await getTokenById(req.params.id);
    if (!token) return res.status(404).json({ error: 'Token non trovato' });
    res.json(token);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected endpoints require authentication
router.post('/', authenticate, async (req, res) => {
  try {
    const token = await createToken(req.body);
    res.status(201).json(token);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/user/:userId/holdings', authenticate, async (req, res) => {
  try {
    const holdings = await getUserHoldings(req.params.userId);
    res.json(holdings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/purchase', authenticate, async (req, res) => {
  try {
    const { amount, moneroTxid } = req.body;
    const holding = await purchaseTokens(req.user.id, req.params.id, amount, moneroTxid);
    res.json(holding);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
    