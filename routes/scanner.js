
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  scanOnion,
  nmapOnion,
  sslScan,
  headersScan,
  osintCrawl,
  fullScan
} = require('../services/scannerService');

// All scanner endpoints require authentication
router.post('/onion', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scanOnion(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/nmap', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await nmapOnion(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/ssl', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await sslScan(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/headers', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await headersScan(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/osint', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await osintCrawl(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/full', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await fullScan(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
