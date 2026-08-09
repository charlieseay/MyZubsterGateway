
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Review = require('../models/Review');

// GET /api/reviews - Lista recensioni
router.get('/', async (req, res) => {
  try {
    const { userId, targetId, orderId, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (userId) filter.reviewer = userId;
    if (targetId) filter.target = targetId;
    if (orderId) filter.order = orderId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate('reviewer', 'username')
        .populate('target', 'username')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Review.countDocuments(filter)
    ]);

    res.json({ success: true, data: reviews, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Errore GET /reviews:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/reviews/:id - Dettaglio recensione
router.get('/:id', async (req, res) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate('reviewer', 'username')
      .populate('target', 'username');
    if (!review) return res.status(404).json({ success: false, error: 'Recensione non trovata' });
    res.json({ success: true, data: review });
  } catch (error) {
    console.error('Errore GET /reviews/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/reviews - Crea recensione
router.post('/', auth, async (req, res) => {
  try {
    const { targetId, orderId, rating, comment } = req.body;
    if (!targetId || !rating) {
      return res.status(400).json({ success: false, error: 'targetId e rating sono obbligatori' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, error: 'Rating deve essere tra 1 e 5' });
    }
    if (targetId === req.user.id) {
      return res.status(400).json({ success: false, error: 'Non puoi recensire te stesso' });
    }

    // Controlla duplicati
    const existing = await Review.findOne({ reviewer: req.user.id, target: targetId, order: orderId });
    if (existing) {
      return res.status(400).json({ success: false, error: 'Hai già recensito questo utente per questo ordine' });
    }

    const review = new Review({
      reviewer: req.user.id,
      target: targetId,
      order: orderId || null,
      rating,
      comment: comment || '',
      createdAt: new Date()
    });
    await review.save();
    res.status(201).json({ success: true, data: review });
  } catch (error) {
    console.error('Errore POST /reviews:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// GET /api/reviews/user/:userId/stats - Statistiche recensioni utente
router.get('/user/:userId/stats', async (req, res) => {
  try {
    const reviews = await Review.find({ target: req.params.userId });
    if (reviews.length === 0) {
      return res.json({ success: true, data: { average: 0, count: 0, distribution: {} } });
    }
    const total = reviews.reduce((sum, r) => sum + r.rating, 0);
    const average = (total / reviews.length).toFixed(2);