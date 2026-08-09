
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Offer = require('../models/Offer');

// GET /api/offers - Lista offerte
router.get('/', async (req, res) => {
  try {
    const { category, userId, status = 'active', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (userId) filter.user = userId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [offers, total] = await Promise.all([
      Offer.find(filter)
        .populate('user', 'username email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Offer.countDocuments(filter)
    ]);

    res.json({ success: true, data: offers, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Errore GET /offers:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/offers/:id - Dettaglio offerta
router.get('/:id', async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id).populate('user', 'username email');
    if (!offer) return res.status(404).json({ success: false, error: 'Offerta non trovata' });
    res.json({ success: true, data: offer });
  } catch (error) {
    console.error('Errore GET /offers/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/offers - Crea offerta
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, category, price, currency, deliveryTime } = req.body;
    if (!title || !description || !price) {
      return res.status(400).json({ success: false, error: 'title, description e price sono obbligatori' });
    }
    const offer = new Offer({
      user: req.user.id,
      title,
      description,
      category: category || 'general',
      price,
      currency: currency || 'XMR',
      deliveryTime: deliveryTime || 7,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await offer.save();
    res.status(201).json({ success: true, data: offer });
  } catch (error) {
    console.error('Errore POST /offers:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// PUT /api/offers/:id - Aggiorna offerta
router.put('/:id', auth, async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, error: 'Offerta non trovata' });
    if (offer.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }
    const allowedFields = ['title', 'description', 'category', 'price', 'currency', 'deliveryTime', 'status'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) offer[field] = req.body[field];
    });
    offer.updatedAt = new Date();
    await offer.save();
    res.json({ success: true, data: offer });
  } catch (error) {
    console.error('Errore PUT /offers/:id:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// DELETE /api/offers/:id - Elimina offerta
router.delete('/:id', auth, async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, error: 'Offerta non trovata' });
    if (offer.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }
    await offer.deleteOne();
    res.json({ success: true, message: 'Offerta eliminata' });
  } catch (error) {
    console.error('Errore DELETE /offers/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
