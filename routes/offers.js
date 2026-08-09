
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Offer = require('../models/Offer');

/**
 * GET /api/offers
 * Lista offerte attive
 */
router.get('/', async (req, res) => {
  try {
    const { category, limit = 20, page = 1, userId } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const filter = {};
    if (category) filter.category = category;
    if (userId) filter.user = userId;
    else filter.status = 'active';

    const [offers, total] = await Promise.all([
      Offer.find(filter)
        .populate('user', 'username email')
        .limit(parseInt(limit))
        .skip(skip)
        .sort({ createdAt: -1 }),
      Offer.countDocuments(filter)
    ]);

    res.json({
      success: true,
      offers,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    console.error('Errore GET /offers:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/offers/:id
 * Dettaglio offerta
 */
router.get('/:id', async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id).populate('user', 'username email');
    if (!offer) {
      return res.status(404).json({ success: false, error: 'Offerta non trovata' });
    }
    res.json({ success: true, offer });
  } catch (error) {
    console.error('Errore GET /offers/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/offers
 * Crea nuova