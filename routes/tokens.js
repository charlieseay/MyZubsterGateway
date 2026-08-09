
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens
} = require('../services/tokenService');

// Endpoint pubblico: lista token attivi
router.get('/', async (req, res) => {
  try {
    const tokens = await getActiveTokens();
    res.json(tokens);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Endpoint pubblico: dettaglio singolo token
router.get('/:id', async (req, res) => {
  try {
    const token = await getTokenById(req.params.id);
    if (!token) return res.status(404).json({ error: 'Token non trovato' });
    res.json(token);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Endpoint protetti: richiedono autenticazione
router.post('/', authenticateToken, async (req, res) => {
  try {
    const token = await createToken(req.body);
    res.status(201).json(token);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get('/user/holdings', authenticateToken, async (req, res) => {
  try {
    const holdings = await getUserHoldings(req.user.id);
    res.json(holdings);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/:id/purchase', authenticateToken, async (req, res) => {
  try {
    const { amount, moneroTxid } = req.body;
    if (!amount) return res.status(400).json({ error: 'Amount richiesto' });
    const holding = await purchaseTokens(req.user.id, req.params.id, amount, moneroTxid);
    res.json(holding);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

module.exports = router;
