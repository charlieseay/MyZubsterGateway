
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens,
  getWalletBalance,
  transferTokens,
  lockTokens,
  unlockTokens,
  getTokenStats
} = require('../services/tokenService');

// GET /api/tokens - Lista token attivi
router.get('/', async (req, res) => {
  try {
    const tokens = await getActiveTokens();
    res.json({ success: true, tokens });
  } catch (error) {
    console.error('Errore GET /tokens:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/:id - Dettaglio token
router.get('/:id', async (req, res) => {
  try {
    const token = await getTokenById(req.params.id);
    if (!token) return res.status(404).json({ success: false, error: 'Token non trovato' });
    res.json({ success: true, token });
  } catch (error) {
    console.error('Errore GET /tokens/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/:id/stats - Statistiche token
router.get('/:id/stats', async (req, res) => {
  try {
    const stats = await getTokenStats(req.params.id);
    res.json({ success: true, stats });
  } catch (error) {
    console.error('Errore GET /tokens/:id/stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tokens - Crea nuovo token
router.post('/', auth, async (req, res) => {
  try {
    const tokenData = { ...req.body, issuer: req.user.id };
    const token = await createToken(tokenData);
    res.status(201).json({ success: true, token });
  } catch (error) {
    console.error('Errore POST /tokens:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/:id/purchase - Acquista token
router.post('/:id/purchase', auth, async (req, res) => {
  try {
    const { amount, moneroTxid } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Importo non valido' });
    }
    const holding = await purchaseTokens(req.user.id, req.params.id, amount, moneroTxid);
    res.json({ success: true, holding });
  } catch (error) {
    console.error('Errore POST /tokens/:id/purchase:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/wallet/holdings - Holdings dell'utente corrente
router.get('/wallet/holdings', auth, async (req, res) => {
  try {
    const holdings = await getUserHoldings(req.user.id);
    res.json({ success: true, holdings });
  } catch (error) {
    console.error('Errore GET /tokens/wallet/holdings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/wallet/balance/:tokenId - Saldo wallet per token
router.get('/wallet/balance/:tokenId', auth, async (req, res) => {
  try {
    const balance = await getWalletBalance(req.user.id, req.params.tokenId);
    res.json({ success: true, balance });
  } catch (error) {
    console.error('Errore GET /tokens/wallet/balance/:tokenId:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/wallet/transfer - Trasferisci token
router.post('/wallet/transfer', auth, async (req, res) => {
  try {
    const { toUserId, tokenId, amount } = req.body;
    if (!toUserId || !tokenId || !amount) {
      return res.status(400).json({ success: false, error: 'Parametri mancanti' });
    }
    const result = await transferTokens(req.user.id, toUserId, tokenId, amount);
    res.json({ success: true, result });
  } catch (error) {
    console.error('Errore POST /tokens/wallet/transfer:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/wallet/lock - Blocca token
router.post('/wallet/lock', auth, async (req, res) => {
  try {
    const { tokenId, amount } = req.body;
    if (!tokenId || !amount) {
      return res.status(400).json({ success: false, error: 'Parametri mancanti' });
    }
    const holding = await lockTokens(req.user.id, tokenId, amount);
    res.json({ success: true, holding });
  } catch (error) {
    console.error('Errore POST /tokens/wallet/lock:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/wallet/unlock - Sblocca token
router.post('/wallet/unlock', auth, async (req, res) => {
  try {
    const { tokenId, amount } = req.body;
    if (!tokenId || !amount) {
      return res.status(400).json({ success: false, error: 'Parametri mancanti' });
    }
    const holding = await unlockTokens(req.user.id, tokenId, amount);
    res.json({ success: true, holding });
  } catch (error) {
    console.error('Errore POST /tokens/wallet/unlock:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
