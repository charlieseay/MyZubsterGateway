
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getBalance, mintNFT, createEscrow } = require('../services/tariService');

/**
 * GET /api/tari/balance
 * Saldo wallet Tari
 */
router.get('/balance', auth, async (req, res) => {
  try {
    const balance = await getBalance();
    res.json({ success: true, balance });
  } catch (error) {
    console.error('Errore GET /tari/balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/tari/nft/mint
 * Minta un nuovo NFT su Tari
 */
router.post('/nft/mint', auth, async (req, res) => {
  try {
    const { name, description, metadata } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, error: 'Nome NFT richiesto' });
    }
    const result = await mintNFT(name, description || '', req.user.id, metadata || {});
    res.status(201).json({ success: true, nft: result });
  } catch (error) {
    console.error('Errore POST /tari/nft/mint:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/tari/escrow
 * Crea escrow multisig su Tari
 */
router.post('/escrow', auth, async (req, res) => {
  try {
    const { amount, sellerId, arbiter } = req.body;
    if (!amount || !sellerId) {
      return res.status(400).json({ success: false, error: 'amount e sellerId richiesti' });
    }
    const result = await createEscrow(amount, req.user.id, sellerId, arbiter || null);
    res.status(201).json({ success: true, escrow: result });
  } catch (error) {
    console.error('Errore POST /tari/escrow:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
