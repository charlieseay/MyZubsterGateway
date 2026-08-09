
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Request = require('../models/Request');

// GET /api/requests - Lista richieste
router.get('/', async (req, res) => {
  try {
    const { category, userId, status = 'open', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (userId) filter.user = userId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [requests, total] = await Promise.all([
      Request.find(filter)
        .populate('user', 'username email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Request.countDocuments(filter)
    ]);

    res.json({ success: true, data: requests, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Errore GET /requests:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/requests/:id - Dettaglio richiesta
router.get('/:id', async (req, res) => {
  try {
    const request = await Request.findById(req.params.id).populate('user', 'username email');
    if (!request) return res.status(404).json({ success: false, error: 'Richiesta non trovata' });
    res.json({ success: true, data: request });
  } catch (error) {
    console.error('Errore GET /requests/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/requests - Crea richiesta
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, category, budget, currency, deadline } = req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, error: 'title e description sono obbligatori' });
    }
    const request = new Request({
      user: req.user.id,
      title,
      description,
      category: category || 'general',
      budget: budget || 0,
      currency: currency || 'XMR',
      deadline: deadline ? new Date(deadline) : null,
      status: 'open',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await request.save();
    res.status(201).json({ success: true, data: request });
  } catch (error) {
    console.error('Errore POST /requests:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// PUT /api/requests/:id - Aggiorna richiesta
router.put('/:id', auth, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, error: 'Richiesta non trovata' });
    if (request.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }
    const allowedFields = ['title', 'description', 'category', 'budget', 'currency', 'deadline', 'status'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) request[field] = req.body[field];
    });
    request.updatedAt = new Date();
    await request.save();
    res.json({ success: true, data: request });
  } catch (error) {
    console.error('Errore PUT /requests/:id:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// DELETE /api/requests/:id - Elimina richiesta
router.delete('/:id', auth, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, error: 'Richiesta non trovata' });
    if (request.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }
    await request.deleteOne();
    res.json({ success: true, message: 'Richiesta eliminata' });
  } catch (error) {
    console.error('Errore DELETE /requests/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
