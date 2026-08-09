
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Offer = require('../models/Offer');
const Request = require('../models/Request');

/**
 * GET /api/marketplace
 * Overview del marketplace (offerte + richieste attive)
 */
router.get('/', async (req, res) => {
  try {
    const { category, limit = 20, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const filter = { status: 'active' };
    if (category) filter.category = category;

    const [offers, requests, totalOffers, totalRequests] = await Promise.all([
      Offer.find(filter).populate('user', 'username').limit(parseInt(limit)).skip(skip).sort({ createdAt: -1 }),
      Request.find(filter).populate('user', 'username').limit(parseInt(limit)).skip(skip).sort({ createdAt: -1 }),
      Offer.countDocuments(filter),
      Request.countDocuments(filter)
    ]);

    res.json({
      success: true,
      marketplace: {
        offers,
        requests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          totalOffers,
          totalRequests
        }
      }
    });
  } catch (error) {
    console.error('Errore GET /marketplace:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/marketplace/stats
 * Statistiche del marketplace
 */
router.get('/stats', async (req, res) => {
  try {
    const [activeOffers, activeRequests, totalOffers, totalRequests] = await Promise.all([
      Offer.countDocuments({ status: 'active' }),
      Request.countDocuments({ status: 'active' }),
      Offer.countDocuments(),
      Request.countDocuments()
    ]);

    res.json({
      success: true,
      stats: {
        activeOffers,
        activeRequests,
        totalOffers,
        totalRequests
      }
    });
  } catch (error) {
    console.error('Errore GET /marketplace/stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/marketplace/search
 * Ricerca nel marketplace
 */
router.get('/search', async (req, res) => {
  try {
    const { q, type = 'all', category, minPrice, maxPrice, limit = 20 } = req.query;
    if (!q) {
      return res.status(400).json({ success: false, error: 'Query di ricerca mancante' });
    }

    const textFilter = { $text: { $search: q }, status: 'active' };
    if (category) textFilter.category = category;
    if (minPrice || maxPrice) {
      textFilter.price = {};
      if (minPrice) textFilter.price.$gte = parseFloat(minPrice);
      if (maxPrice) textFilter.price.$lte = parseFloat(maxPrice);
    }

    let offers = [], requests = [];

    if (type === 'all' || type === 'offers') {
      offers = await Offer.find(textFilter)
        .populate('user', 'username')
        .limit(parseInt(limit))
        .sort({ score: { $meta: 'textScore' } });
    }

    if (type === 'all' || type === 'requests') {
      requests = await Request.find(textFilter)
        .populate('user', 'username')
        .limit(parseInt(limit))
        .sort({ score: { $meta: 'textScore' } });
    }

    res.json({ success: true, results: { offers, requests, query: q } });
  } catch (error) {
    console.error('Errore GET /marketplace/search:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
