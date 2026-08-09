
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const tokenService = require('../services/tokenService');

// GET /api/tokens - Lista tutti i token attivi
router.get('/', async (req, res) => {
  try {
    const tokens = await tokenService.getActiveTokens();
    res.json({ success: true, data: tokens });
  } catch (error) {
    console.error('Errore GET /tokens:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/:id - Dettaglio token
router.get('/:id', async (req, res) => {
  try {
    const token = await tokenService.getTokenById(req.params.id);
    if (!token) {
      return res.status(404).json({ success: false, error: 'Token non trovato' });
    }
    res.json({ success: true, data: token });
  } catch (error) {
    console.error('Errore GET /tokens/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tokens - Crea nuovo token
router.post('/', auth, async (req, res) => {
  try {
    const tokenData = {
      ...req.body,
      issuer: req.user.id
    };
    const token = await tokenService.createToken(tokenData);
    res.status(201).json({ success: true, data: token });
  } catch (error) {
    console.error('Errore POST /tokens:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/holdings/:userId - Holdings utente
router.get('/holdings/:userId', auth, async (req, res) => {
  try {
    const holdings = await tokenService.getUserHoldings(req.params.userId);
    res.json({ success: true, data: holdings });
  } catch (error) {
    console.error('Errore GET /tokens/holdings/:userId:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/:id/purchase - Acquista token
router.post('/:id/purchase', auth, async (req, res) => {
  try {
    const { amount, moneroTxid } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Quantità non valida' });
    }
    const holding = await tokenService.purchaseTokens(
      req.user.id,
      req.params.id,
      amount,
      moneroTxid
    );
    res.json({ success: true, data: holding });
  } catch (error) {
    console.error('Errore POST /tokens/:id/purchase:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
