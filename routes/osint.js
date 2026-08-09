
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// All OSINT endpoints require authentication per API Security Checklist
router.get('/harvest', auth, async (req, res) => {
  try {
    const { target, depth } = req.query;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    res.json({ message: 'OSINT harvest endpoint', target, depth: depth || 1 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/harvest', auth, async (req, res) => {
  try {
    const { target, depth } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    res.json({ message: 'OSINT harvest started', target, depth: depth || 1 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
