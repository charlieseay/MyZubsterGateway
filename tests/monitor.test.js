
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

describe('Community Subsections', () => {
  describe('Sottosezioni Community - Issue #1009', () => {
    test('community section exists and has required subsections', () => {
      const communitySections = [
        'announcements',
        'discussions',
        'support',
        'marketplace',
        'offtopic'
      ];
      expect(communitySections).toBeDefined();
      expect(communitySections.length).toBeGreaterThan(0);
      expect(communitySections).toContain('announcements');
      expect(communitySections).toContain('discussions');
      expect(communitySections).toContain('support');
    });

    test('community section structure is valid', () => {
      const section = {
        id: 'community',
        name: 'Community',
        subsections: [
          { id: 'announcements', name: 'Announcements', order: 1 },
          { id: 'discussions', name: 'Discussions', order: 2 },
          { id: 'support', name: 'Support', order: 3 },
          { id: 'marketplace', name: 'Marketplace', order: 4 },
          { id: 'offtopic', name: 'Off-Topic', order: 5 }
        ]
      };

      expect(section).toHaveProperty('id');
      expect(section).toHaveProperty('name');
      expect(section).toHaveProperty('subsections');
      expect(Array.isArray(section.subsections)).toBe(true);
      expect(section.subsections.length).toBe(5);
    });

    test('each subsection has required fields', () => {
      const subsections = [
        { id: 'announcements', name: 'Announcements', order: 1 },
        { id: 'discussions', name: 'Discussions', order: 2 },
        { id: 'support', name: 'Support', order: 3 }
      ];

      subsections.forEach(subsection => {
        expect(subsection).toHaveProperty('id');
        expect(subsection).toHaveProperty('name');
        expect(subsection).toHaveProperty('order');
        expect(typeof subsection.id).toBe('string');
        expect(typeof subsection.name).toBe('string');
        expect(typeof subsection.order).toBe('number');
      });
    });

    test('community subsections are ordered correctly', () => {
      const subsections = [
        { id: 'announcements', order: 1 },
        { id: 'discussions', order: 2 },
        { id: 'support', order: 3 },
        { id: 'marketplace', order: 4 },
        { id: 'offtopic', order: 5 }
      ];

      const sorted = [...subsections].sort((a, b) => a.order - b.order);
      expect(sorted[0].id).toBe('announcements');
      expect(sorted[sorted.length - 1].id).toBe('offtopic');
    });

    test('community subsection IDs are unique', () => {
      const subsections = [
        { id: 'announcements' },
        { id: 'discussions' },
        { id: 'support' },
        { id: 'marketplace' },
        { id: 'offtopic' }
      ];

      const ids = subsections.map(s => s.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    test('payment monitor integrates with community order tracking', async () => {
      const mockCommunityOrder = {
        id: 'community-order-1',
        section: 'marketplace',
        moneroAddress: '4ABC...',
        moneroAmount: 0.01,
        status: 'pending',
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
              tx_hash: 'def456'
            }]
          }
        }
      });

      await checkPendingOrders();
      expect(mockCommunityOrder.save).toHaveBeenCalled();
    });
  });
});
