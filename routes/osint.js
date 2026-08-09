
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const path = require('path');

// GET /api/osint/status - Stato del servizio OSINT
router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      service: 'osint',
      status: 'operational',
      harvester: 'my_harvester.py',
      capabilities: ['harvest', 'btc-extract', 'xmr-extract', 'link-crawl']
    }
  });
});

// POST /api/osint/harvest - Avvia harvesting su target onion
router.post('/harvest', auth, async (req, res) => {
  try {
    const { target, depth = 1 } = req.body;

    if (!target) {
      return res.status(400).json({ success: false, error: 'Target obbligatorio' });
    }

    // Validazione target onion
    if (!/^(http:\/\/)?[a-z2-7]{16,56}\.onion/i.test(target)) {
      return res.status(400).json({ success: false, error: 'Target .onion non valido' });
    }

    // Validazione depth
    const depthNum = parseInt(depth);
    if (isNaN(depthNum) || depthNum < 1 || depthNum > 3) {
      return res.status(400).json({ success: false, error: 'Depth deve essere tra 1 e 3' });
    }

    const harvesterPath = path.join(__dirname, '../tools/osint/my_harvester.py');
    const outputFile = `/tmp/harvest_${Date.now()}.json`;

    // Esegui harvester come script Python
    const cmd = `python3 ${harvesterPath}`;
    
    // Risposta asincrona - avvia il processo e ritorna subito con job ID
    const jobId = `harvest_${Date.now()}`;
    
    res.json({
      success: true,
      data: {
        jobId,
        target,
        depth: depthNum,
        status: 'started',
        message: 'Harvesting avviato. Usa GET /api/osint/results/:jobId per i risultati.'
      }
    });

    // Esegui in background
    execPromise(cmd, { timeout: 300000 }).catch(err => {
      console.error(`Errore harvester job ${jobId}:`, err.message);
    });

  } catch (error) {
    console.error('Errore POST /osint/harvest:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/osint/results/:jobId - Recupera risultati harvesting
router.get('/results/:jobId', auth, async (req, res) => {
  try {
    const { jobId } = req.params;
    
    // Validazione jobId
    if (!/^harvest_\d+$/.test(jobId)) {
      return res.status(400).json({ success: false, error: 'JobId non valido' });
    }

    const fs = require('fs');
    const outputFile = `/tmp/${jobId}.json`;
    
    if (!fs.existsSync(outputFile)) {
      return res.json({
        success: true,
        data: {
          jobId,
          status: 'pending',
          message: 'Risultati non ancora disponibili o job non trovato'
        }
      });
    }

    const results = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
    res.json({ success: true, data: { jobId, status: 'completed', results } });

  } catch (error) {
    console.error('Errore GET /osint/results/:jobId:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
