
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens
} = require('../services/tokenService');

/**
 * GET /api/tokens
 * Lista tutti i token attivi nell'ecosistema
 */
router.get('/', async (req, res) => {
  try {
    const tokens = await getActiveTokens();
    res.json({ success: true, tokens });
  } catch (error) {
    console.error('Errore GET /tokens:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tokens/:id
 * Dettaglio singolo token
 */
router.get('/:id', async (req, res) => {
  try {
    const token = await getTokenById(req.params.id);
    if (!token) {
      return res.status(404).json({ success: false, error: 'Token non trovato' });
    }
    res.json({ success: true, token });
  } catch (error) {
    console.error('Errore GET /tokens/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/tokens
 * Crea un nuovo token nell'ecosistema
 */
router.post('/', auth, async (req, res) => {
  try {
    const tokenData = {
      ...req.body,
      issuer: req.user.id
    };
    const token = await createToken(tokenData);
    res.status(201).json({ success: true, token });
  } catch (error) {
    console.error('Errore POST /tokens:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tokens/user/holdings
 * Holdings dell'utente autenticato
 */
router.get('/user/holdings', auth, async (req, res) => {
  try {
    const holdings = await getUserHoldings(req.user.id);
    res.json({ success: true, holdings });
  } catch (error) {
    console.error('Errore GET /tokens/user/holdings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/tokens/:id/purchase
 * Acquista token
 */
router.post('/:id/purchase', auth, async (req, res) => {
  try {
    const { amount, moneroTxid } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Quantità non valida' });
    }
    const holding = await purchaseTokens(req.user.id, req.params.id, amount, moneroTxid);
    res.json({ success: true, holding });
  } catch (error) {
    console.error('Errore POST /tokens/:id/purchase:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
