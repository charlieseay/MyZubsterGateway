
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Tutti gli endpoint escrow richiedono autenticazione
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const Escrow = require('../models/Escrow');
    const escrows = await Escrow.find({ 
      $or: [{ buyer: req.user.id }, { seller: req.user.id }] 
    });
    res.json(escrows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { amount, seller, terms } = req.body;
    if (!amount || !seller) return res.status(400).json({ error: 'amount e seller richiesti' });
    res.status(201).json({ message: 'Escrow creato', buyer: req.user.id, seller, amount });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
