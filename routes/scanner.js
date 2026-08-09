
const express = require('express');
const router = express.Router();
const scannerService = require('../services/scannerService');
const { authenticate } = require('../middleware/auth');

// All scanner endpoints are protected - require authentication
router.post('/onion', authenticate, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scannerService.scanOnion(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/nmap', authenticate, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scannerService.nmapOnion(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/ssl', authenticate, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scannerService.sslScan(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/headers', authenticate, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scannerService.headersScan(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/osint', authenticate, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scannerService.osintCrawl(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/full', authenticate, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scannerService.fullScan(target);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
    