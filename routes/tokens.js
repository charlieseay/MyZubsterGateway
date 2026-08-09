
const express = require('express');
const router = express.Router();
const tokenService = require('../services/tokenService');
const { authenticate } = require('../middleware/auth');

// GET /api/tokens - public endpoint to list active tokens
router.get('/', async (req, res) => {
  try {
    const tokens = await tokenService.getActiveTokens();
    res.json(tokens);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/tokens/:id - public endpoint to get token by id
router.get('/:id', async (req, res) => {
  try {
    const token = await tokenService.getTokenById(req.params.id);
    if (!token) return res.status(404).json({ error: 'Token non trovato' });
    res.json(token);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/tokens/holdings/:userId - protected: requires auth
router.get('/holdings/:userId', authenticate, async (req, res) => {
  try {
    const holdings = await tokenService.getUserHoldings(req.params.userId);
    res.json(holdings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/tokens - protected: requires auth
router.post('/', authenticate, async (req, res) => {
  try {
    const token = await tokenService.createToken(req.body);
    res.status(201).json(token);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/tokens/:id/purchase - protected: requires auth
router.post('/:id/purchase', authenticate, async (req, res) => {
  try {
    const { amount, moneroTxid } = req.body;
    const holding = await tokenService.purchaseTokens(
      req.user.id || req.user._id,
      req.params.id,
      amount,
      moneroTxid
    );
    res.json(holding);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
    