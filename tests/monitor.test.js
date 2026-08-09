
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
  test('community growth tracker - should track new members', () => {
    const communityStats = {
      platform: 'telegram',
      members: 0,
      newMembers: [],
      joinDate: new Date().toISOString()
    };

    const addMember = (stats, member) => {
      stats.newMembers.push(member);
      stats.members += 1;
      return stats;
    };

    const updated = addMember(communityStats, { id: 1, username: 'user1' });
    expect(updated.members).toBe(1);
    expect(updated.newMembers).toHaveLength(1);
    expect(updated.platform).toBe('telegram');
  });

  test('community growth tracker - should calculate growth rate', () => {
    const calculateGrowthRate = (previousCount, currentCount) => {
      if (previousCount === 0) return 100;
      return ((currentCount - previousCount) / previousCount) * 100;
    };

    const growthRate = calculateGrowthRate(100, 150);
    expect(growthRate).toBe(50);

    const growthRateFromZero = calculateGrowthRate(0, 10);
    expect(growthRateFromZero).toBe(100);
  });

  test('community growth tracker - should generate invite link', () => {
    const generateInviteLink = (channelName) => {
      if (!channelName) throw new Error('Channel name required');
      return `https://t.me/${channelName}`;
    };

    const link = generateInviteLink('mychannel');
    expect(link).toBe('https://t.me/mychannel');
    expect(() => generateInviteLink('')).toThrow('Channel name required');
  });

  test('community growth tracker - should validate member data', () => {
    const validateMember = (member) => {
      if (!member || !member.id) return false;
      if (!member.username && !member.firstName) return false;
      return true;
    };

    expect(validateMember({ id: 1, username: 'testuser' })).toBe(true);
    expect(validateMember({ id: 2, firstName: 'John' })).toBe(true);
    expect(validateMember({ id: 3 })).toBe(false);
    expect(validateMember(null)).toBe(false);
  });
});
