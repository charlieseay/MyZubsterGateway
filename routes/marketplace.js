
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Endpoint pubblici
router.get('/listings', async (req, res) => {
  try {
    const Offer = require('../models/Offer');
    const offers = await Offer.find({ status: 'active' });
    res.json(offers);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/listings/:id', async (req, res) => {
  try {
    const Offer = require('../models/Offer');
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ error: 'Offerta non trovata' });
    res.json(offer);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Endpoint protetti
router.post('/listings', authenticateToken, async (req, res) => {
  try {
    res.status(201).json({ message: 'Offerta creata', userId: req.user.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/listings/:id', authenticateToken, async (req, res) => {
  try {
    res.json({ message: 'Offerta aggiornata', id: req.params.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/listings/:id', authenticateToken, async (req, res) => {
  try {
    res.json({ message: 'Offerta eliminata', id: req.params.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
