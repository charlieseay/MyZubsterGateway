
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const moneroService = require('../services/moneroService');
const Order = require('../models/Order');

/**
 * GET /api/payments/address
 * Genera indirizzo Monero per pagamento
 */
router.get('/address', auth, async (req, res) => {
  try {
    const address = await moneroService.getNewAddress();
    res.json({ success: true, address });
  } catch (error) {
    console.error('Errore GET /payments/address:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/balance
 * Saldo wallet Monero
 */
router.get('/balance', auth, async (req, res) => {
  try {
    const balance = await moneroService.getBalance();
    res.json({ success: true, balance });
  } catch (error) {
    console.error('Errore GET /payments/balance:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/payments/verify
 * Verifica pagamento Monero per un ordine
 */
router.post('/verify', auth, async (req, res) => {
  try {
    const { orderId, txHash } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, error: 'orderId richiesto' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Ordine non trovato' });
    }

    // Verifica che l'utente sia il compratore
    if (order.buyer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Accesso negato' });
    }

    // Controlla pagamento via moneroService
    let verified = false;
    try {
      const payments = await moneroService.checkPayment(order.moneroAddress, order.amount);
      verified = payments && payments.length > 0;
    } catch (e) {
      console.warn('Verifica Monero fallita:', e.message);
    }

    if (verified) {
      order.status = 'paid';
      order.moneroTxid = txHash || '';
      order.paidAt = new Date();
      await order.save();
    }

    res.json({ success: true, verified, order });
  } catch (error) {
    console.error('Errore POST /payments/verify:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/transactions
 * Storico transazioni dell'utente
 */
router.get('/transactions', auth, async (req, res) => {
  try {
    const { limit = 20, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const orders = await Order.find({
      $or: [{ buyer: req.user.id }, { seller: req.user.id }],
      status: { $in: ['paid', 'completed'] }
    })
      .populate('buyer seller', 'username')
      .limit(parseInt(limit))
      .skip(skip)
      .sort({ paidAt: -1, createdAt: -1 });

    res.json({
      success: true,
      transactions: orders,
      pagination: { page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (error) {
    console.error('Errore GET /payments/transactions:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
