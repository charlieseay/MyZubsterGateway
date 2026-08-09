
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Lettura pubblica
router.get('/:userId', async (req, res) => {
  try {
    const ReputationNFT = require('../models/ReputationNFT');
    const rep = await ReputationNFT.find({ user: req.params.userId });
    res.json(rep);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Modifica protetta
router.post('/', authenticateToken, async (req, res) => {
  try {
    res.status(201).json({ message: 'Reputazione aggiornata', userId: req.user.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
