
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API v1 routes (includes Swagger docs)
try {
  const apiV1Router = require('./api/v1/index');
  app.use('/api/v1', apiV1Router);
} catch (e) {
  console.warn('⚠️  API v1 router non disponibile:', e.message);
}

// Import routes
try {
  const bookingsRouter = require('./routes/bookings');
  app.use('/api/bookings', bookingsRouter);
} catch (e) {
  console.warn('⚠️  Bookings router non disponibile:', e.message);
}

try {
  const skillsRouter = require('./routes/skills');
  app.use('/api/skills', skillsRouter);
} catch (e) {
  console.warn('⚠️  Skills router non disponibile:', e.message);
}

try {
  const usersRouter = require('./routes/users');
  app.use('/api/users', usersRouter);
} catch (e) {
  console.warn('⚠️  Users router non disponibile:', e.message);
}

try {
  const authRouter = require('./routes/auth');
  app.use('/api/auth', authRouter);
} catch (e) {
  console.warn('⚠️  Auth router non disponibile:', e.message);
}

try {
  const reviewsRouter = require('./routes/reviews');
  app.use('/api/reviews', reviewsRouter);
} catch (e) {
  console.warn('⚠️  Reviews router non disponibile:', e.message);
}

try {
  const paymentsRouter = require('./routes/payments');
  app.use('/api/payments', paymentsRouter);
} catch (e) {
  console.warn('⚠️  Payments router non disponibile:', e.message);
}

try {
  const notificationsRouter = require('./routes/notifications');
  app.use('/api/notifications', notificationsRouter);
} catch (e) {
  console.warn('⚠️  Notifications router non disponibile:', e.message);
}

// Root redirect to docs
app.get('/', (req, res) => {
  res.redirect('/api/v1/docs');
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Endpoint ${req.method} ${req.path} non trovato`,
    docs: '/api/v1/docs'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Errore server:', err);
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message || 'Errore interno del server'
  });
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Server avviato su porta ${PORT}`);
    console.log(`📚 Documentazione API: http://localhost:${PORT}/api/v1/docs`);
    console.log(`📋 OpenAPI JSON: http://localhost:${PORT}/api/v1/docs.json`);
  });
}

module.exports = app;
