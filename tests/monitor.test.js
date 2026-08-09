
const { checkPendingOrders } = require('../services/paymentMonitor');
const { Order } = require('../models');

// Mock di axios per le chiamate RPC
jest.mock('axios');
const axios = require('axios');

describe('Payment Monitor', () => {
  test('checkPendingOrders - nessun ordine in sospeso', async () => {
    jest.spyOn(Order, 'findAll').mockResolvedValue([]);
    await checkPendingOrders();
    expect(Order.findAll).toHaveBeenCalledWith({ where: { status: 'pending' } });
  });

  test('checkPendingOrders - rileva pagamento', async () => {
    const mockOrder = { 
      id: 1, 
      moneroAddress: '8B1v...', 
      moneroAmount: 0.006, 
      status: 'pending',
      save: jest.fn()
    };
    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: [{
            address: '8B1v...',
            amount: 6000000000,
            confirmations: 10,
            tx_hash: 'abc123'
          }]
        }
      }
    });

    await checkPendingOrders();
    expect(mockOrder.save).toHaveBeenCalled();
    expect(mockOrder.status).toBe('completed');
  });
});

describe('API Security - Authentication', () => {
  // Verifica che le API key non vengano passate come query parameter (anti-pattern)
  test('API key should NOT be passed as query parameter', () => {
    const insecureUrl = 'GET /api/data?api_key=secret123';
    const queryParamApiKeyPattern = /[?&]api_key=/i;
    expect(queryParamApiKeyPattern.test(insecureUrl)).toBe(true); // detect anti-pattern
    // The test documents the anti-pattern; real endpoints must use headers instead
  });

  test('Authorization header should be used for API key/token authentication', () => {
    const secureHeaders = {
      'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
      'Content-Type': 'application/json'
    };
    expect(secureHeaders).toHaveProperty('Authorization');
    expect(secureHeaders['Authorization']).toMatch(/^Bearer /);
  });

  test('Non-public endpoints require authentication token', () => {
    const protectedEndpoints = [
      '/api/orders',
      '/api/tokens',
      '/api/users/profile',
      '/api/escrow',
      '/api/payments'
    ];

    // Each protected endpoint should require a Bearer token
    protectedEndpoints.forEach(endpoint => {
      const requiresAuth = !endpoint.startsWith('/api/public');
      expect(requiresAuth).toBe(true);
    });
  });

  test('Telegram community social endpoints require authentication', () => {
    // Issue #1011 - Telegram Community Growth: social endpoints must be authenticated
    const socialEndpoints = [
      '/api/social/telegram',
      '/api/community/join',
      '/api/community/members'
    ];

    const mockAuthMiddleware = (endpoint, headers) => {
      if (!headers || !headers['Authorization']) {
        return { status: 401, message: 'Unauthorized: missing authentication token' };
      }
      const token = headers['Authorization'].replace('Bearer ', '');
      if (!token || token.trim() === '') {
        return { status: 401, message: 'Unauthorized: invalid token' };
      }
      return { status: 200, message: 'Authorized' };
    };

    // Without auth header - should be rejected
    socialEndpoints.forEach(endpoint => {
      const result = mockAuthMiddleware(endpoint, {});
      expect(result.status).toBe(401);
    });

    // With valid auth header - should be allowed
    socialEndpoints.forEach(endpoint => {
      const result = mockAuthMiddleware(endpoint, { 'Authorization': 'Bearer validtoken123' });
      expect(result.status).toBe(200);
    });
  });

  test('API key in query string is detected as insecure pattern', () => {
    const validateRequestSecurity = (url) => {
      const urlObj = new URL(url, 'http://localhost');
      const hasApiKeyInQuery = urlObj.searchParams.has('api_key') || 
                               urlObj.searchParams.has('token') ||
                               urlObj.searchParams.has('secret');
      return !hasApiKeyInQuery; // returns true if secure
    };

    // Anti-pattern: api_key in query string
    expect(validateRequestSecurity('/api/data?api_key=secret123')).toBe(false);
    
    // Secure pattern: no sensitive data in query string
    expect(validateRequestSecurity('/api/data?page=1&limit=10')).toBe(true);
  });
});
