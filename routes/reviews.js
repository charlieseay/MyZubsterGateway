
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Lettura pubblica
router.get('/', async (req, res) => {
  try {
    const Review = require('../models/Review');
    const reviews = await Review.find({});
    res.json(reviews);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const Review = require('../models/Review');
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ error: 'Recensione non trovata' });
    res.json(review);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Scrittura protetta
router.post('/', authenticateToken, async (req, res) => {
  try {
    const Review = require('../models/Review');
    const review = new Review({ ...req.body, author: req.user.id });
    await review.save();
    res.status(201).json(review);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const Review = require('../models/Review');
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ error: 'Recensione non trovata' });
    if (review.author.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Non autorizzato' });
    }
    await review.remove();
    res.json({ message: 'Recensione eliminata' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
