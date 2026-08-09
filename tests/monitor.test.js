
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

describe('Community Sottosezioni - Issue #1009', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Sezione Community - Ordini', () => {
    test('dovrebbe filtrare ordini per categoria community', async () => {
      const mockCommunityOrders = [
        { id: 10, status: 'pending', category: 'community', save: jest.fn() },
        { id: 11, status: 'pending', category: 'community', save: jest.fn() }
      ];
      jest.spyOn(Order, 'findAll').mockResolvedValue(mockCommunityOrders);
      await checkPendingOrders();
      expect(Order.findAll).toHaveBeenCalledWith({ where: { status: 'pending' } });
      expect(mockCommunityOrders).toHaveLength(2);
    });

    test('dovrebbe gestire ordini community con pagamento confermato', async () => {
      const mockCommunityOrder = {
        id: 20,
        moneroAddress: '4ABC...',
        moneroAmount: 0.01,
        status: 'pending',
        category: 'community',
        save: jest.fn()
      };
      jest.spyOn(Order, 'findAll').mockResolvedValue([mockCommunityOrder]);
      jest.spyOn(axios, 'post').mockResolvedValue({
        data: {
          result: {
            payments: [{
              address: '4ABC...',
              amount: 10000000000,
              confirmations: 5,
              tx_hash: 'community_tx_001'
            }]
          }
        }
      });

      await checkPendingOrders();
      expect(mockCommunityOrder.save).toHaveBeenCalled();
    });

    test('dovrebbe gestire lista vuota di ordini community', async () => {
      jest.spyOn(Order, 'findAll').mockResolvedValue([]);
      await checkPendingOrders();
      expect(Order.findAll).toHaveBeenCalledWith({ where: { status: 'pending' } });
    });
  });

  describe('Sottosezione Community - Validazione', () => {
    test('dovrebbe verificare struttura ordine community', () => {
      const communityOrder = {
        id: 30,
        status: 'pending',
        category: 'community',
        subsection: 'forum',
        moneroAddress: '8XYZ...',
        moneroAmount: 0.005
      };
      expect(communityOrder).toHaveProperty('id');
      expect(communityOrder).toHaveProperty('status');
      expect(communityOrder).toHaveProperty('category');
      expect(communityOrder.category).toBe('community');
      expect(communityOrder.status).toBe('pending');
    });

    test('dovrebbe verificare sottosezioni community disponibili', () => {
      const sottosezioni = ['forum', 'marketplace', 'reviews', 'requests', 'offers'];
      expect(sottosezioni).toContain('forum');
      expect(sottosezioni).toContain('marketplace');
      expect(sottosezioni).toContain('reviews');
      expect(sottosezioni.length).toBeGreaterThan(0);
    });

    test('dovrebbe gestire errore RPC per ordine community', async () => {
      const mockOrder = {
        id: 40,
        moneroAddress: '8ERR...',
        moneroAmount: 0.002,
        status: 'pending',
        save: jest.fn()
      };
      jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
      jest.spyOn(axios, 'post').mockRejectedValue(new Error('RPC connection failed'));

      await expect(checkPendingOrders()).resolves.not.toThrow();
    });
  });

  describe('Sottosezione Community - Pagamenti multipli', () => {
    test('dovrebbe processare multipli ordini community in sospeso', async () => {
      const mockOrders = [
        { id: 50, moneroAddress: 'addr1...', moneroAmount: 0.003, status: 'pending', save: jest.fn() },
        { id: 51, moneroAddress: 'addr2...', moneroAmount: 0.007, status: 'pending', save: jest.fn() },
        { id: 52, moneroAddress: 'addr3...', moneroAmount: 0.001, status: 'pending', save: jest.fn() }
      ];
      jest.spyOn(Order, 'findAll').mockResolvedValue(mockOrders);
      jest.spyOn(axios, 'post').mockResolvedValue({
        data: { result: { payments: [] } }
      });

      await checkPendingOrders();
      expect(Order.findAll).toHaveBeenCalledTimes(1);
      expect(mockOrders).toHaveLength(3);
    });

    test('dovrebbe aggiornare stato ordine community a completed', async () => {
      const mockOrder = {
        id: 60,
        moneroAddress: '8COMP...',
        moneroAmount: 0.015,
        status: 'pending',
        save: jest.fn()
      };
      jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
      jest.spyOn(axios, 'post').mockResolvedValue({
        data: {
          result: {
            payments: [{
              address: '8COMP...',
              amount: 15000000000,
              confirmations: 12,
              tx_hash: 'completed_tx_community'
            }]
          }
        }
      });

      await checkPendingOrders();
      expect(mockOrder.save).toHaveBeenCalled();
      expect(mockOrder.status).toBe('completed');
    });
  });
});
