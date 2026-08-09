
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Lettura pubblica
router.get('/', async (req, res) => {
  try {
    const Offer = require('../models/Offer');
    const offers = await Offer.find({ status: 'active' });
    res.json(offers);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const Offer = require('../models/Offer');
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ error: 'Offerta non trovata' });
    res.json(offer);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Scrittura protetta
router.post('/', authenticateToken, async (req, res) => {
  try {
    const Offer = require('../models/Offer');
    const offer = new Offer({ ...req.body, seller: req.user.id });
    await offer.save();
    res.status(201).json(offer);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const Offer = require('../models/Offer');
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ error: 'Offerta non trovata' });
    if (offer.seller.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Non autorizzato' });
    }
    Object.assign(offer, req.body);
    await offer.save();
    res.json(offer);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const Offer = require('../models/Offer');
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ error: 'Offerta non trovata' });
    if (offer.seller.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Non autorizzato' });
    }
    await offer.remove();
    res.json({ message: 'Offerta eliminata' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
