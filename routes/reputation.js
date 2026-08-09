
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const reputationService = require('../services/reputationService');

/**
 * GET /api/reputation/:userId
 * Reputazione di un utente
 */
router.get('/:userId', async (req, res) => {
  try {
    const reputation = await reputationService.getUserReputation(req.params.userId);
    if (!reputation) {
      return res.status(404).json({ success: false, error: 'Reputazione non trovata' });
    }
    res.json({ success: true, reputation });
  } catch (error) {
    console.error('Errore GET /reputation/:userId:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reputation/:userId/nfts
 * NFT di reputazione di un utente
 */
router.get('/:userId/nfts', async (req, res) => {
  try {
    const nfts = await reputationService.getReputationNFTs(req.params.userId);
    res.json({ success: true, nfts: nfts || [] });
  } catch (error) {
    console.error('Errore GET /reputation/:userId/nfts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/reputation/mint
 * Minta NFT di reputazione (admin o sistema)
 */
router.post('/mint', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Solo gli admin possono mintare NFT di reputazione' });
    }
    const { userId, level, metadata } = req.body;
    if (!userId || !level) {
      return res.status(400).json({ success: false, error: 'userId e level richiesti' });
    }
    const nft = await reputationService.mintReputationNFT(userId, level, metadata || {});
    res.status(201).json({ success: true, nft });
  } catch (error) {
    console.error('Errore POST /reputation/mint:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
