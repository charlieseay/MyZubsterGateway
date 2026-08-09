
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  scanOnion,
  nmapOnion,
  sslScan,
  headersScan,
  osintCrawl,
  fullScan
} = require('../services/scannerService');

// Tutti gli endpoint scanner richiedono autenticazione
router.use(authenticateToken);

router.post('/onion', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await scanOnion(target);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/nmap', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await nmapOnion(target);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/ssl', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await sslScan(target);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/headers', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await headersScan(target);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/osint', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await osintCrawl(target);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/full', async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target richiesto' });
    const result = await fullScan(target);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
