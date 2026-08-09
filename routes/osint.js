
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');

// All OSINT endpoints require authentication
router.get('/', authenticate, async (req, res) => {
  res.json({ message: 'OSINT API - authenticated access only' });
});

router.post('/harvest', authenticate, async (req, res) => {
  try {
    const { target, depth } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    res.json({ message: 'Harvest task queued', target, depth: depth || 1 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
    