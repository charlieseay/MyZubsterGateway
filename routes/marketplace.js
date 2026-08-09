
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Offer = require('../models/Offer');
const Request = require('../models/Request');

// GET /api/marketplace - Lista offerte e richieste
router.get('/', async (req, res) => {
  try {
    const { type, category, minPrice, maxPrice, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let result = { offers: [], requests: [], total: 0 };

    if (!type || type === 'offers') {
      const filter = { status: 'active' };
      if (category) filter.category = category;
      if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = parseFloat(minPrice);
        if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
      }
      result.offers = await Offer.find(filter)
        .populate('user', 'username')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));
    }

    if (!type || type === 'requests') {
      const filter = { status: 'open' };
      if (category) filter.category = category;
      result.requests = await Request.find(filter)
        .populate('user', 'username')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Errore GET /marketplace:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketplace/stats - Statistiche marketplace
router.get('/stats', async (req, res) => {
  try {
    const [totalOffers, activeOffers, totalRequests, openRequests] = await Promise.all([
      Offer.countDocuments(),
      Offer.countDocuments({ status: 'active' }),
      Request.countDocuments(),
      Request.countDocuments({ status: 'open' })
    ]);
    res.json({
      success: true,
      data: {
        offers: { total: totalOffers, active: activeOffers },
        requests: { total: totalRequests, open: openRequests }
      }
    });
  } catch (error) {
    console.error('Errore GET /marketplace/stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketplace/search - Ricerca nel marketplace
router.get('/search', async (req, res) => {
  try {
    const { q, type } = req.query;
    if (!q) return res.status(400).json({ success: false, error: 'Query di ricerca mancante' });

    const searchRegex = new RegExp(q, 'i');
    const results = {};

    if (!type || type === 'offers') {
      results.offers = await Offer.find({
        $or: [{ title: searchRegex }, { description: searchRegex }],
        status: 'active'
      }).populate('user', 'username').limit(20);
    }

    if (!type || type === 'requests') {
      results.requests = await Request.find({
        $or: [{ title: searchRegex }, { description: searchRegex }],
        status: 'open'
      }).populate('user', 'username').limit(20);
    }

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Errore GET /marketplace/search:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
