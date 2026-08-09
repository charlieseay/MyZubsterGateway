
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/darkmarket';
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('✅ MongoDB connesso');
}).catch(err => {
  console.error('❌ Errore MongoDB:', err.message);
});

// Routes - Core
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/offers', require('./routes/offers'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/escrow', require('./routes/escrow'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/skills', require('./routes/skills'));
app.use('/api/marketplace', require('./routes/marketplace'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/reputation', require('./routes/reputation'));
app.use('/api/admin', require('./routes/admin'));

// Routes - Ecosistema completo (Issue #985)
app.use('/api/tokens', require('./routes/tokens'));
app.use('/api/tari', require('./routes/tari'));
app.use('/api/scanner', require('./routes/scanner'));
app.use('/api/osint', require('./routes/osint'));
app.use('/api/onion', require('./routes/onion'));
app.use('/api/ai', require('./routes/ai'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'operational',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    ecosystem: {
      tokens: 'active',
      tari: 'active',
      scanner: 'active',
      osint: 'active',
      monero: 'active',
      marketplace: 'active'
    }
  });
});

// API Info endpoint
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'API Ecosistema Completo',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      offers: '/api/offers',
      orders: '/api/orders',
      payments: '/api/payments',
      escrow: '/api/escrow',
      reviews: '/api/reviews',
      requests: '/api/requests',
      skills: '/api/skills',
      marketplace: '/api/marketplace',
      transactions: '/api/transactions',
      reputation: '/api/reputation',
      admin: '/api/admin',
      tokens: '/api/tokens',
      tari: '/api/tari',
      scanner: '/api/scanner',
      osint: '/api/osint',
      onion: '/api/onion',
      ai: '/api/ai',
      health: '/api/health'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint non trovato' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Errore server:', err);
  res.status(500).json({ success: false, error: 'Errore interno del server' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server avviato su porta ${PORT}`);
  console.log(`📡 API disponibili su http://localhost:${PORT}/api`);
});

module.exports = app;
