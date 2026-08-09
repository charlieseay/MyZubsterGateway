
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Tutti gli endpoint transazioni richiedono autenticazione
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const Transaction = require('../models/Transaction');
    const transactions = await Transaction.find({ user: req.user.id });
    res.json(transactions);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const Transaction = require('../models/Transaction');
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ error: 'Transazione non trovata' });
    res.json(tx);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
