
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
  transferTokens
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

// GET /api/tokens/wallet/balance - Saldo wallet utente
router.get('/wallet/balance', auth, async (req, res) => {
  try {
    const wallet = await getWalletBalance(req.user.id);
    res.json({ success: true, wallet });
  } catch (error) {
    console.error('Errore GET /tokens/wallet/balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/holdings/:userId - Holdings di un utente
router.get('/holdings/:userId', auth, async (req, res) => {
  try {
    const holdings = await getUserHoldings(req.params.userId);
    res.json({ success: true, holdings });
  } catch (error) {
    console.error('Errore GET /tokens/holdings/:userId:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/transfer - Trasferisci token
router.post('/transfer', auth, async (req, res) => {
  try {
    const { toUserId, tokenId, amount } = req.body;
    if (!toUserId || !tokenId || !amount) {
      return res.status(400).json({ success: false, error: 'Parametri mancanti: toUserId, tokenId, amount' });
    }
    const result = await transferTokens(req.user.id, toUserId, tokenId, Number(amount));
    res.json({ success: true, transfer: result });
  } catch (error) {
    console.error('Errore POST /tokens/transfer:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
