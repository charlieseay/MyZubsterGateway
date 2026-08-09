
const express = require('express');
const router = express.Router();
const tariService = require('../services/tariService');
const { authenticate } = require('../middleware/auth');

// All Tari endpoints require authentication
router.get('/balance', authenticate, async (req, res) => {
  try {
    const balance = await tariService.getBalance();
    res.json(balance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/mint-nft', authenticate, async (req, res) => {
  try {
    const { name, description, owner, metadata } = req.body;
    if (!name || !owner) return res.status(400).json({ error: 'name e owner richiesti' });
    const result = await tariService.mintNFT(name, description, owner, metadata || {});
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/escrow', authenticate, async (req, res) => {
  try {
    const { amount, buyer, seller, arbiter } = req.body;
    if (!amount || !buyer || !seller || !arbiter) {
      return res.status(400).json({ error: 'amount, buyer, seller, arbiter richiesti' });
    }
    const result = await tariService.createEscrow(amount, buyer, seller, arbiter);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
    