
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Order = require('../models/Order');

/**
 * GET /api/orders
 * Lista ordini dell'utente autenticato
 */
router.get('/', auth, async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const filter = {
      $or: [{ buyer: req.user.id }, { seller: req.user.id }]
    };
    if (status) filter.status = status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('buyer seller', 'username email')
        .limit(parseInt(limit))
        .skip(skip)
        .sort({ createdAt: -1 }),
      Order.countDocuments(filter)
    ]);

    res.json({
      success: true,
      orders,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    console.error('Errore GET /orders:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/orders/:id
 * Dettaglio ordine
 */
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('buyer seller', 'username email');
    if (!order) {
      return res.status(404).json({ success: false, error: 'Ordine non trovato' });
    }
    const isParty =
      order.buyer._id.toString() === req.user.id ||
      order.seller._id.toString() === req.user.id;
    if (!isParty && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Accesso negato' });
    }
    res.json({ success: true, order });
  } catch (error) {
    console.error('Errore GET /orders/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/orders
 * Crea nuovo ordine
 */
router.post('/', auth, async (req, res) => {
  try {
    const { sellerId, offerId, amount, moneroAddress, description } = req.body;
    if (!sellerId || !amount) {
      return res.status(400).json({ success: false, error: 'Parametri mancanti: sellerId, amount' });
    }

    const order = new Order({
      buyer: req.user.id,
      seller: sellerId,
      offer: offerId || null,
      amount,
      moneroAddress: moneroAddress || '',
      description: description || '',
      status: 'pending',
      createdAt: new Date()
    });
    await order.save();

    res.status(201).json({ success: true, order });
  } catch (error) {
    console.error('Errore POST /orders:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/orders/:id/status
 * Aggiorna stato ordine
 */
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'paid', 'processing', 'completed', 'cancelled', 'disputed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: `Stato non valido. Valori ammessi: ${validStatuses.join(', ')}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Ordine non trovato' });
    }

    const isParty =
      order.buyer.toString() === req.user.id ||
      order.seller.toString() === req.user.id;
    if (!isParty && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Accesso negato' });
    }

    order.status = status;
    order.updatedAt = new Date();
    await order.save();

    res.json({ success: true, order });
  } catch (error) {
    console.error('Errore PUT /orders/:id/status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/orders/:id
 * Cancella ordine (solo se pending)
 */
router.delete('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Ordine non trovato' });
    }
    if (order.buyer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Accesso negato' });
    }
    if (order.status !== 'pending') {
      return res.status(400).json({ success: false, error: 'Impossibile cancellare un ordine non in stato pending' });
    }
    order.status = 'cancelled';
    order.updatedAt = new Date();
    await order.save();
    res.json({ success: true, message: 'Ordine cancellato' });
  } catch (error) {
    console.error('Errore DELETE /orders/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
