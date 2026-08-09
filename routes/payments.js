
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Tutti gli endpoint pagamenti richiedono autenticazione
router.use(authenticateToken);

router.get('/status/:orderId', async (req, res) => {
  try {
    const Order = require('../models/Order');
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ error: 'Ordine non trovato' });
    // Verifica che l'utente sia il proprietario
    if (order.userId && order.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Accesso non autorizzato' });
    }
    res.json({ status: order.status, amount: order.moneroAmount });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/create', async (req, res) => {
  try {
    const { amount, currency } = req.body;
    if (!amount) return res.status(400).json({ error: 'Amount richiesto' });
    res.json({ message: 'Pagamento creato', userId: req.user.id, amount, currency });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
