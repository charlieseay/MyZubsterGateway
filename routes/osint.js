
const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');

// All OSINT endpoints require authentication (API Security Checklist)
router.use(authenticate);

router.get('/status', (req, res) => {
  res.json({ status: 'OSINT service active', user: req.user });
});

module.exports = router;
    