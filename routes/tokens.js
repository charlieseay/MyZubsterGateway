
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens,
  transferTokens,
  updateWalletAddress,
  getWalletBalance,
  lockTokens,
  unlockTokens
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

// GET /api/tokens/holdings/:userId - Holdings di un utente
router.get('/holdings/:userId', authenticate, async (req, res) => {
  try {
    const holdings = await getUserHoldings(req.params.userId);
    res.json({ success: true, holdings });
  } catch (error) {
    console.error('Errore GET /tokens/holdings/:userId:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tokens/wallet/:tokenId/balance - Saldo wallet
router.get('/wallet/:tokenId/balance', authenticate, async (req, res) => {
  try {
    const balance = await getWalletBalance(req.user.id, req.params.tokenId);
    res.json({ success: true, balance });
  } catch (error) {
    console.error('Errore GET /tokens/wallet/:tokenId/balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tokens - Crea nuovo token
router.post('/', authenticate, async (req, res) => {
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
router.post('/:id/purchase', authenticate, async (req, res) => {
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

// POST /api/tokens/:id/transfer - Trasferisci token
router.post('/:id/transfer', authenticate, async (req, res) => {
  try {
    const { toUserId, amount } = req.body;
    if (!toUserId) {
      return res.status(400).json({ success: false, error: 'Destinatario non specificato' });
    }
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Importo non valido' });
    }
    const result = await transferTokens(req.user.id, toUserId, req.params.id, amount);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Errore POST /tokens/:id/transfer:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// PUT /api/tokens/:id/wallet - Aggiorna indirizzo wallet
router.put('/:id/wallet', authenticate, async (req, res) => {
  try {
    const { walletAddress } = req.body;
    if (!walletAddress) {
      return res.status(400).json({ success: false, error: 'Indirizzo wallet mancante' });
    }
    const holding = await updateWalletAddress(req.user.id, req.params.id, walletAddress);
    res.json({ success: true, holding });
  } catch (error) {
    console.error('Errore PUT /tokens/:id/wallet:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/:id/lock - Blocca token
router.post('/:id/lock', authenticate, async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Importo non valido' });
    }
    const holding = await lockTokens(req.user.id, req.params.id, amount);
    res.json({ success: true, holding });
  } catch (error) {
    console.error('Errore POST /tokens/:id/lock:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// POST /api/tokens/:id/unlock - Sblocca token
router.post('/:id/unlock', authenticate, async (req, res) => {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Importo non valido' });
    }
    const holding = await unlockTokens(req.user.id, req.params.id, amount);
    res.json({ success: true, holding });
  } catch (error) {
    console.error('Errore POST /tokens/:id/unlock:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
