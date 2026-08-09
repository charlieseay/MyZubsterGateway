
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const reputationService = require('../services/reputationService');

// GET /api/reputation/:userId - Reputazione di un utente
router.get('/:userId', async (req, res) => {
  try {
    const reputation = await reputationService.getUserReputation(req.params.userId);
    res.json({ success: true, data: reputation });
  } catch (error) {
    console.error('Errore GET /reputation/:userId:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/reputation/:userId/nfts - NFT di reputazione di un utente
router.get('/:userId/nfts', async (req, res) => {
  try {
    const nfts = await reputationService.getUserReputationNFTs(req.params.userId);
    res.json({ success: true, data: nfts, count: nfts.length });
  } catch (error) {
    console.error('Errore GET /reputation/:userId/nfts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/reputation/mint - Mint NFT di reputazione
router.post('/mint', auth, async (req, res) => {
  try {
    const { targetUserId, level, metadata } = req.body;
    if (!targetUserId || !level) {
      return res.status(400).json({ success: false, error: 'targetUserId e level sono obbligatori' });
    }
    const nft = await reputationService.mintReputationNFT(req.user.id, targetUserId, level, metadata);
    res.status(201).json({ success: true, data: nft });
  } catch (error) {
    console.error('Errore POST /reputation/mint:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// GET /api/reputation/leaderboard - Classifica reputazione
router.get('/leaderboard/top', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const leaderboard = await reputationService.getLeaderboard(parseInt(limit));
    res.json({ success: true, data: leaderboard });
  } catch (error) {
    console.error('Errore GET /reputation/leaderboard:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
