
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
  test('should track new community members joining', () => {
    const community = {
      platform: 'telegram',
      members: [],
      addMember(member) {
        this.members.push({ ...member, joinedAt: new Date().toISOString() });
        return this.members.length;
      },
      getMemberCount() {
        return this.members.length;
      }
    };

    const count = community.addMember({ id: 1, username: 'user1' });
    expect(count).toBe(1);
    expect(community.getMemberCount()).toBe(1);
    expect(community.members[0].username).toBe('user1');
    expect(community.members[0].joinedAt).toBeDefined();
  });

  test('should calculate community growth rate', () => {
    const calculateGrowthRate = (previousCount, currentCount) => {
      if (previousCount === 0) return 100;
      return ((currentCount - previousCount) / previousCount) * 100;
    };

    const growthRate = calculateGrowthRate(100, 150);
    expect(growthRate).toBe(50);

    const growthFromZero = calculateGrowthRate(0, 10);
    expect(growthFromZero).toBe(100);
  });

  test('should handle community invite link generation', () => {
    const generateInviteLink = (channelName, inviteCode) => {
      if (!channelName || !inviteCode) return null;
      return `https://t.me/${channelName}/${inviteCode}`;
    };

    const link = generateInviteLink('mycommunity', 'abc123');
    expect(link).toBe('https://t.me/mycommunity/abc123');

    const invalidLink = generateInviteLink('', 'abc123');
    expect(invalidLink).toBeNull();
  });

  test('should track engagement metrics', () => {
    const metrics = {
      messages: 0,
      activeUsers: new Set(),
      recordMessage(userId) {
        this.messages += 1;
        this.activeUsers.add(userId);
      },
      getEngagementScore() {
        return {
          totalMessages: this.messages,
          uniqueActiveUsers: this.activeUsers.size
        };
      }
    };

    metrics.recordMessage('user1');
    metrics.recordMessage('user2');
    metrics.recordMessage('user1');

    const score = metrics.getEngagementScore();
    expect(score.totalMessages).toBe(3);
    expect(score.uniqueActiveUsers).toBe(2);
  });
});
