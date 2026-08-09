
const express = require('express');
const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Importa sub-routes se disponibili
try {
  const bookingsRouter = require('../routes/bookings');
  router.use('/bookings', bookingsRouter);
} catch (e) {}

try {
  const authRouter = require('../../routes/auth');
  router.use('/auth', authRouter);
} catch (e) {}

try {
  const usersRouter = require('../../routes/users');
  router.use('/users', usersRouter);
} catch (e) {}

module.exports = router;
