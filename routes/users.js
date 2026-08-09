
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Profilo pubblico
router.get('/:id/profile', async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.params.id, '-password -email');
    if (!user) return res.status(404).json({ error: 'Utente non trovato' });
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Endpoint protetti
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.id, '-password');
    if (!user) return res.status(404).json({ error: 'Utente non trovato' });
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/me', authenticateToken, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: req.body },
      { new: true, select: '-password' }
    );
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
