
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Tutti gli endpoint AI richiedono autenticazione
router.use(authenticateToken);

router.post('/query', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Prompt richiesto' });
    
    // Integrazione con deepseekService se disponibile
    try {
      const deepseekService = require('../services/deepseekService');
      const result = await deepseekService.query(prompt);
      res.json(result);
    } catch (serviceErr) {
      res.json({ message: 'AI query ricevuta', prompt, userId: req.user.id });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
