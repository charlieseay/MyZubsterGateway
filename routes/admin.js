
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const adminMiddleware = require('../middleware/admin');

// Tutti gli endpoint admin richiedono autenticazione + ruolo admin
router.use(authenticateToken);
router.use(adminMiddleware);

router.get('/dashboard', (req, res) => {
  res.json({ message: 'Admin dashboard', user: req.user });
});

router.get('/users', async (req, res) => {
  try {
    const User = require('../models/User');
    const users = await User.find({}, '-password');
    res.json(users);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
