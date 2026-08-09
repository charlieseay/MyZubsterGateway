
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const tariService = require('../services/tariService');

// GET /api/tari/balance - Saldo wallet Tari
router.get('/balance', auth, async (req, res) => {
  try {
    const balance = await tariService.getBalance();
    res.json({ success: true, data: balance });
  } catch (error) {
    console.error('Errore GET /tari/balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tari/mint-nft - Mint NFT su Tari
router.post('/mint-nft', auth, async (req, res) => {
  try {
    const { name, description, metadata } = req.body;
    if (!name || !description) {
      return res.status(400).json({ success: false, error: 'Nome e descrizione obbligatori' });
    }
    const result = await tariService.mintNFT(name, description, req.user.id, metadata || {});
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /tari/mint-nft:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/tari/escrow - Crea escrow Tari
router.post('/escrow', auth, async (req, res) => {
  try {
    const { amount, buyer, seller, arbiter } = req.body;
    if (!amount || !buyer || !seller) {
      return res.status(400).json({ success: false, error: 'amount, buyer e seller obbligatori' });
    }
    const result = await tariService.createEscrow(amount, buyer, seller, arbiter);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /tari/escrow:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
