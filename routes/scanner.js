
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const scannerService = require('../services/scannerService');

// Validazione target onion
function validateOnionTarget(target) {
  if (!target) return false;
  // Accetta formato .onion con o senza http://
  return /^(http:\/\/)?[a-z2-7]{16,56}\.onion(:\d+)?(\/.*)?$/i.test(target);
}

// GET /api/scanner/status - Stato del servizio scanner
router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      service: 'scanner',
      status: 'operational',
      capabilities: ['onionscan', 'nmap', 'ssl', 'headers', 'osint', 'full']
    }
  });
});

// POST /api/scanner/onion - Scansione OnionScan
router.post('/onion', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!validateOnionTarget(target)) {
      return res.status(400).json({ success: false, error: 'Target .onion non valido' });
    }
    const result = await scannerService.scanOnion(target);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /scanner/onion:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/scanner/nmap - Scansione Nmap via Tor
router.post('/nmap', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!validateOnionTarget(target)) {
      return res.status(400).json({ success: false, error: 'Target .onion non valido' });
    }
    const result = await scannerService.nmapOnion(target);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /scanner/nmap:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/scanner/ssl - Scansione SSL/TLS
router.post('/ssl', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) {
      return res.status(400).json({ success: false, error: 'Target obbligatorio' });
    }
    const result = await scannerService.sslScan(target);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /scanner/ssl:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/scanner/headers - Analisi headers HTTP
router.post('/headers', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!validateOnionTarget(target)) {
      return res.status(400).json({ success: false, error: 'Target .onion non valido' });
    }
    const result = await scannerService.headersScan(target);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /scanner/headers:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/scanner/osint - OSINT Crawl
router.post('/osint', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!validateOnionTarget(target)) {
      return res.status(400).json({ success: false, error: 'Target .onion non valido' });
    }
    const result = await scannerService.osintCrawl(target);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /scanner/osint:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/scanner/full - Scansione completa
router.post('/full', auth, async (req, res) => {
  try {
    const { target } = req.body;
    if (!validateOnionTarget(target)) {
      return res.status(400).json({ success: false, error: 'Target .onion non valido' });
    }
    const result = await scannerService.fullScan(target);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Errore POST /scanner/full:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
