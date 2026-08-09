
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Tutti gli endpoint OSINT richiedono autenticazione
router.use(authenticateToken);

router.get('/status', (req, res) => {
  res.json({ status: 'OSINT service online', user: req.user });
});

module.exports = router;
