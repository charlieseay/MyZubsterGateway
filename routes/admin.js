
const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const adminMiddleware = require('../middleware/admin');

// All admin endpoints require authentication + admin role (API Security Checklist)
router.use(authenticate);
router.use(adminMiddleware);

router.get('/dashboard', (req, res) => {
  res.json({ message: 'Admin dashboard', user: req.user });
});

module.exports = router;
    