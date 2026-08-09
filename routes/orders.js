
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Tutti gli endpoint ordini richiedono autenticazione
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const Order = require('../models/Order');
    const orders = await Order.find({ userId: req.user.id });
    res.json(orders);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const Order = require('../models/Order');
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Ordine non trovato' });
    res.json(order);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async (req, res) => {
  try {
    res.status(201).json({ message: 'Ordine creato', userId: req.user.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
