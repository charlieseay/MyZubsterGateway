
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

describe('Telegram Community Growth - Issue #1011', () => {
  test('community invite link generation', () => {
    const generateInviteLink = (channelId, referralCode) => {
      if (!channelId) throw new Error('Channel ID is required');
      const base = `https://t.me/${channelId}`;
      return referralCode ? `${base}?start=${referralCode}` : base;
    };

    expect(generateInviteLink('mycommunity')).toBe('https://t.me/mycommunity');
    expect(generateInviteLink('mycommunity', 'ref123')).toBe('https://t.me/mycommunity?start=ref123');
    expect(() => generateInviteLink(null)).toThrow('Channel ID is required');
  });

  test('community member count tracking', () => {
    const memberStats = {
      total: 0,
      active: 0,
      newToday: 0
    };

    const addMember = (stats) => ({
      ...stats,
      total: stats.total + 1,
      newToday: stats.newToday + 1,
      active: stats.active + 1
    });

    const updated = addMember(memberStats);
    expect(updated.total).toBe(1);
    expect(updated.newToday).toBe(1);
    expect(updated.active).toBe(1);
  });

  test('community growth rate calculation', () => {
    const calculateGrowthRate = (currentMembers, previousMembers) => {
      if (previousMembers === 0) return 100;
      return ((currentMembers - previousMembers) / previousMembers) * 100;
    };

    expect(calculateGrowthRate(110, 100)).toBeCloseTo(10);
    expect(calculateGrowthRate(100, 0)).toBe(100);
    expect(calculateGrowthRate(90, 100)).toBeCloseTo(-10);
  });

  test('community announcement formatting', () => {
    const formatAnnouncement = (title, body, link) => {
      if (!title || !body) throw new Error('Title and body are required');
      let msg = `📢 *${title}*\n\n${body}`;
      if (link) msg += `\n\n🔗 ${link}`;
      return msg;
    };

    const result = formatAnnouncement('New Feature', 'Check out our latest update', 'https://example.com');
    expect(result).toContain('📢');
    expect(result).toContain('New Feature');
    expect(result).toContain('Check out our latest update');
    expect(result).toContain('https://example.com');
    expect(() => formatAnnouncement(null, null)).toThrow('Title and body are required');
  });

  test('referral tracking for community growth', () => {
    const referrals = new Map();

    const trackReferral = (referrerId, newMemberId) => {
      if (!referrerId || !newMemberId) throw new Error('Both IDs required');
      if (!referrals.has(referrerId)) {
        referrals.set(referrerId, []);
      }
      referrals.get(referrerId).push(newMemberId);
      return referrals.get(referrerId).length;
    };

    expect(trackReferral('user1', 'user2')).toBe(1);
    expect(trackReferral('user1', 'user3')).toBe(2);
    expect(trackReferral('user2', 'user4')).toBe(1);
    expect(() => trackReferral(null, 'user5')).toThrow('Both IDs required');
  });
});
