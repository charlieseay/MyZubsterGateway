
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Lettura pubblica
router.get('/', async (req, res) => {
  try {
    const Request = require('../models/Request');
    const requests = await Request.find({ status: 'open' });
    res.json(requests);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const Request = require('../models/Request');
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ error: 'Richiesta non trovata' });
    res.json(request);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Scrittura protetta
router