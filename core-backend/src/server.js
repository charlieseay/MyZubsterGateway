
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
  console.warn('⚠️  API v1 router non caricato:', e.message);
}

// Import routes
const routeFiles = [
  { path: '../routes/auth', mount: '/api/auth' },
  { path: '../routes/users', mount: '/api/users' },
  { path: '../routes/bookings', mount: '/api/bookings' },
  { path: '../routes/skills', mount: '/api/skills' },
  { path: '../routes/reviews', mount: '/api/reviews' },
  { path: '../routes/payments', mount: '/api/payments' },
  { path: '../routes/notifications', mount: '/api/notifications' },
  { path: '../routes/fee', mount: '/api/fee' },
  { path: '../routes/feeRoutes', mount: '/api/fees' }
];

for (const route of routeFiles) {
  try {
    const router = require(route.path);
    app.use(route.mount, router);
  } catch (e) {
    // Route non disponibile, continua
  }
}

// Redirect root to docs
app.get('/', (req, res) => {
  res.redirect('/api/v1/docs');
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint non trovato',
    code: 404,
    docs: '/api/v1/docs'
  });
});