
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
  test('should track new community members', () => {
    const communityStats = {
      platform: 'telegram',
      members: 0,
      growth: []
    };

    const addMember = (stats, username) => {
      stats.members += 1;
      stats.growth.push({ username, joinedAt: new Date().toISOString() });
      return stats;
    };

    const updated = addMember(communityStats, 'new_user_1');
    expect(updated.members).toBe(1);
    expect(updated.growth).toHaveLength(1);
    expect(updated.growth[0].username).toBe('new_user_1');
  });

  test('should calculate growth rate', () => {
    const previousCount = 100;
    const currentCount = 150;
    const growthRate = ((currentCount - previousCount) / previousCount) * 100;
    expect(growthRate).toBe(50);
  });

  test('should handle community invite link generation', () => {
    const generateInviteLink = (channelId) => {
      if (!channelId) throw new Error('Channel ID required');
      return `https://t.me/joinchat/${channelId}`;
    };

    const link = generateInviteLink('abc123XYZ');
    expect(link).toContain('https://t.me/joinchat/');
    expect(link).toContain('abc123XYZ');
  });

  test('should throw error when channel ID is missing', () => {
    const generateInviteLink = (channelId) => {
      if (!channelId) throw new Error('Channel ID required');
      return `https://t.me/joinchat/${channelId}`;
    };

    expect(() => generateInviteLink(null)).toThrow('Channel ID required');
  });

  test('should aggregate daily growth metrics', () => {
    const dailyMetrics = [
      { date: '2024-01-01', newMembers: 10 },
      { date: '2024-01-02', newMembers: 25 },
      { date: '2024-01-03', newMembers: 15 }
    ];

    const totalNewMembers = dailyMetrics.reduce((sum, day) => sum + day.newMembers, 0);
    const avgDailyGrowth = totalNewMembers / dailyMetrics.length;

    expect(totalNewMembers).toBe(50);
    expect(avgDailyGrowth).toBeCloseTo(16.67, 1);
  });
});
