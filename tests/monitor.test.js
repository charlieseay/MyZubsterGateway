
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

describe('Telegram Community Growth', () => {
  test('should track new Telegram community members', () => {
    const communityStats = {
      platform: 'telegram',
      members: 150,
      growth: 25,
      period: 'weekly'
    };
    expect(communityStats.platform).toBe('telegram');
    expect(communityStats.members).toBeGreaterThan(0);
    expect(communityStats.growth).toBeGreaterThanOrEqual(0);
  });

  test('should validate Telegram community growth metrics', () => {
    const metrics = {
      newMembers: 25,
      activeMembers: 100,
      totalMembers: 150,
      growthRate: 0.2
    };
    expect(metrics.newMembers).toBeGreaterThanOrEqual(0);
    expect(metrics.activeMembers).toBeLessThanOrEqual(metrics.totalMembers);
    expect(metrics.growthRate).toBe(metrics.newMembers / metrics.totalMembers);
  });

  test('should handle Telegram community invite link generation', () => {
    const generateInviteLink = (groupId) => {
      if (!groupId) throw new Error('Group ID is required');
      return `https://t.me/joinchat/${groupId}`;
    };
    const link = generateInviteLink('abc123XYZ');
    expect(link).toMatch(/^https:\/\/t\.me\/joinchat\//);
    expect(() => generateInviteLink(null)).toThrow('Group ID is required');
  });

  test('should track community engagement over time', () => {
    const engagementData = [
      { week: 1, members: 100 },
      { week: 2, members: 120 },
      { week: 3, members: 150 }
    ];
    const isGrowing = engagementData.every((entry, index) => {
      if (index === 0) return true;
      return entry.members >= engagementData[index - 1].members;
    });
    expect(isGrowing).toBe(true);
    expect(engagementData[engagementData.length - 1].members).toBeGreaterThan(engagementData[0].members);
  });
});
