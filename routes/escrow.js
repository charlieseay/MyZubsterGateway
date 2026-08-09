
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Escrow = require('../models/Escrow');
const { createEscrow } = require('../services/tariService');

// GET /api/escrow - Lista escrow dell'utente
router.get('/', auth, async (req, res) => {
  try {
    const escrows = await Escrow.find({
      $or: [{ buyer: req.user.id }, { seller: req.user.id }]
    }).populate('buyer seller', 'username email').sort({ createdAt: -1 });
    res.json({ success: true, data: escrows, count: escrows.length });
  } catch (error) {
    console.error('Errore GET /escrow:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/escrow/:id - Dettaglio escrow
router.get('/:id', auth, async (req, res) => {
  try {
    const escrow = await Escrow.findById(req.params.id)
      .populate('buyer seller', 'username email');
    if (!escrow) return res.status(404).json({ success: false, error: 'Escrow non trovato' });
    res.json({ success: true, data: escrow });
  } catch (error) {
    console.error('Errore GET /escrow/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/escrow - Crea nuovo escrow
router.post('/', auth, async (req, res) => {
  try {
    const { sellerId, amount, description, arbiter } = req.body;
    if (!sellerId || !amount) {
      return res.status(400).json({ success: false, error: 'sellerId e amount sono obbligatori' });
    }

    // Crea escrow su Tari
    let tariEscrow = null;
    try {
      tariEscrow = await createEscrow(amount, req.user.id, sellerId, arbiter);
    } catch (e) {
      console.warn('Tari escrow non disponibile, creazione locale:', e.message);
    }

    const escrow = new Escrow({
      buyer: req.user.id,
      seller: sellerId,
      amount,
      description: description || '',
      status: 'pending',
      tariEscrowId: tariEscrow ? tariEscrow.escrow_id : null,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await escrow.save();
    res.status(201).json({ success: true, data: escrow });
  } catch (error) {
    console.error('Errore POST /escrow:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// PUT /api/escrow/:id/release - Rilascia fondi escrow
router.put('/:id/release', auth, async (req, res) => {
  try {
    const escrow = await Escrow.findById(req.params.id);
    if (!escrow) return res.status(404).json({ success: false, error: 'Escrow non trovato' });
    if (escrow.buyer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }
    if (escrow.status !== 'pending') {
      return res.status(400).json({ success: false, error: 'Escrow non in stato pending' });
    }
    escrow.status = 'released';
    escrow.updatedAt = new Date();
    await escrow.save();
    res.json({ success: true, data: escrow, message: 'Fondi rilasciati' });
  } catch (error) {
    console.error('Errore PUT /escrow/:id/release:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/escrow/:id/dispute - Apri disputa
router.put('/:id/dispute', auth, async (req, res) => {
  try {
    const escrow = await Escrow.findById(req.params.id);
    if (!escrow) return res.status(404).json({ success: false, error: 'Escrow non trovato' });
    const isParty = escrow.buyer.toString() === req.user.id || escrow.seller.toString() === req.user.id;
    if (!isParty) return res.status(403).json({ success: false, error: 'Non autorizzato' });
    if (escrow.status !== 'pending') {
      return res.status(400).json({ success: false, error: 'Escrow non in stato pending' });
    }
    escrow.status = 'disputed';
    escrow.disputeReason = req.body.reason || '';
    escrow.updatedAt = new Date();
    await escrow.save();
    res.json({ success: true, data: escrow, message: 'Disputa aperta' });
  } catch (error) {
    console.error('Errore PUT /escrow/:id/dispute:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/escrow/:id/refund - Rimborsa buyer
router.put('/:id/refund', auth, async (req, res) => {
  try {
    const escrow = await Escrow.findById(req.params.id);
    if (!escrow) return res.status(404).json({ success: false, error: 'Escrow non trovato' });
    if (escrow.seller.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Non autorizzato' });
    }
    escrow.status = 'refunded';
    escrow.updatedAt = new Date();
    await escrow.save();
    res.json({ success: true, data: escrow, message: 'Rimborso effettuato' });
  } catch (error) {
    console.error('Errore PUT /escrow/:id/refund:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
