
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getBalance, mintNFT, createEscrow } = require('../services/tariService');

// Tutti gli endpoint Tari richiedono autenticazione
router.use(authenticateToken);

router.get('/balance', async (req, res) => {
  try {
    const balance = await getBalance();
    res.json(balance);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/mint-nft', async (req, res) => {
  try {
    const { name, description, owner, metadata } = req.body;
    if (!name || !owner) return res.status(400).json({ error: 'name e owner richiesti' });
    const result = await mintNFT(name, description, owner, metadata || {});
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/escrow', async (req, res) => {
  try {
    const { amount, buyer, seller, arbiter } = req.body;
    if (!amount || !buyer || !seller) {
      return res.status(400).json({ error: 'amount, buyer e seller richiesti' });
    }
    const result = await createEscrow(amount, buyer, seller, arbiter);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
