
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Escrow = require('../models/Escrow');
const { createEscrow } = require('../services/tariService');

/**
 * GET /api/escrow
 * Lista escrow dell'utente
 */
router.get('/', auth, async (req, res) => {
  try {
    const escrows = await Escrow.find({
      $or: [{ buyer: req.user.id }, { seller: req.user.id }]
    }).populate('buyer seller', 'username email');
    res.json({ success: true, escrows });
  } catch (error) {
    console.error('Errore GET /escrow:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/escrow/:id
 * Dettaglio escrow
 */
router.get('/:id', auth, async (req, res) => {
  try {
    const escrow = await Escrow.findById(req.params.id)
      .populate('buyer seller', 'username email');
    if (!escrow) {
      return res.status(404).json({ success: false, error: 'Escrow non trovato' });
    }
    // Verifica accesso
    if (
      escrow.buyer._id.toString() !== req.user.id &&
      escrow.seller._id.toString() !== req.user.id &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, error: 'Accesso negato' });
    }
    res.json({ success: true, escrow });
  } catch (error) {
    console.error('Errore GET /escrow/:id:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/escrow
 * Crea nuovo escrow
 */
router.post('/', auth, async (req, res) => {
  try {
    const { sellerId, amount, description, arbiter } = req.body;
    if (!sellerId || !amount) {
      return res.status(400).json({ success: false, error: 'Parametri mancanti: sellerId, amount' });
    }

    // Crea escrow on-chain (Tari)
    let tariEscrowId = null;
    try {
      const tariResult = await createEscrow(amount, req.user.id, sellerId, arbiter);
      tariEscrowId = tariResult?.escrow_id || null;
    } catch (tariError) {
      console.warn('Tari escrow creation failed, proceeding without on-chain:', tariError.message);
    }

    const escrow = new Escrow({
      buyer: req.user.id,
      seller: sellerId,
      amount,
      description: description || '',
      status: 'pending',
      tariEscrowId,
      arbiter: arbiter || null,
      createdAt: new Date()
    });
    await escrow.save();

    res.status(201).json({ success: true, escrow });
  } catch (error) {
    console.error('Errore POST /escrow:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/escrow/:id/release
 * Rilascia fondi escrow al venditore
 */
router.put('/:id/release', auth, async (req, res) => {
  try {
    const escrow = await Escrow.findById(req.params.id);
    if (!escrow) {
      return res.status(404).json({ success: false, error: 'Escrow non trovato' });
    }
    if (escrow.buyer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Solo il compratore può rilasciare i fondi' });
    }
    if (escrow.status !== 'pending' && escrow.status !== 'funded') {
      return res.status(400).json({ success: false, error: `Impossibile rilasciare escrow in stato: ${escrow.status}` });
    }
    escrow.status = 'released';
    escrow.releasedAt = new Date();
    await escrow.save();
    res.json({ success: true, escrow });
  } catch (error) {
    console.error('Errore PUT /escrow/:id/release:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/escrow/:id/dispute
 * Apri disputa su escrow
 */
router.put('/:id/dispute', auth, async (req, res) => {
  try {
    const escrow = await Escrow.findById(req.params.id);
    if (!escrow) {
      return res.status(404).json({ success: false, error: 'Escrow non trovato' });
    }
    const isParty =
      escrow.buyer.toString() === req.user.id ||
      escrow.seller.toString() === req.user.id;
    if (!isParty && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Accesso negato' });
    }
    if (escrow.status !== 'pending' && escrow.status !== 'funded') {
      return res.status(400).json({ success: false, error: `Impossibile aprire disputa su escrow in stato: ${escrow.status}` });
    }
    escrow.status = 'disputed';
    escrow.disputeReason = req.body.reason || '';
    escrow.disputedAt = new Date();
    await escrow.save();
    res.json({ success: true, escrow });
  } catch (error) {
    console.error('Errore PUT /escrow/:id/dispute:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
