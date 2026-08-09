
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
  test('should track community member count', () => {
    const community = {
      platform: 'telegram',
      name: 'Official Community',
      members: 0,
      addMember: function() { this.members += 1; },
      removeMember: function() { if (this.members > 0) this.members -= 1; },
      getMemberCount: function() { return this.members; }
    };

    community.addMember();
    community.addMember();
    community.addMember();
    expect(community.getMemberCount()).toBe(3);

    community.removeMember();
    expect(community.getMemberCount()).toBe(2);
  });

  test('should calculate community growth rate', () => {
    const calculateGrowthRate = (initialCount, finalCount, periodDays) => {
      if (initialCount === 0) return 0;
      const growth = ((finalCount - initialCount) / initialCount) * 100;
      return Math.round(growth * 100) / 100;
    };

    const growthRate = calculateGrowthRate(100, 150, 30);
    expect(growthRate).toBe(50);

    const noGrowth = calculateGrowthRate(100, 100, 30);
    expect(noGrowth).toBe(0);

    const decline = calculateGrowthRate(200, 150, 30);
    expect(decline).toBe(-25);
  });

  test('should validate Telegram community invite link format', () => {
    const isValidTelegramLink = (link) => {
      const telegramLinkRegex = /^https:\/\/t\.me\/[a-zA-Z0-9_+]+$/;
      return telegramLinkRegex.test(link);
    };

    expect(isValidTelegramLink('https://t.me/community_group')).toBe(true);
    expect(isValidTelegramLink('https://t.me/+AbCdEfGhIjKlMnOp')).toBe(true);
    expect(isValidTelegramLink('http://t.me/group')).toBe(false);
    expect(isValidTelegramLink('https://telegram.me/group')).toBe(false);
    expect(isValidTelegramLink('')).toBe(false);
  });

  test('should track community engagement metrics', () => {
    const engagementTracker = {
      messages: [],
      addMessage: function(userId, text, timestamp) {
        this.messages.push({ userId, text, timestamp: timestamp || Date.now() });
      },
      getActiveUsers: function(windowMs) {
        const cutoff = Date.now() - windowMs;
        const recent = this.messages.filter(m => m.timestamp >= cutoff);
        return [...new Set(recent.map(m => m.userId))].length;
      },
      getTotalMessages: function() {
        return this.messages.length;
      }
    };

    const now = Date.now();
    engagementTracker.addMessage('user1', 'Hello!', now - 1000);
    engagementTracker.addMessage('user2', 'Hi there!', now - 2000);
    engagementTracker.addMessage('user1', 'How are you?', now - 3000);
    engagementTracker.addMessage('user3', 'Good morning', now - 100000);

    expect(engagementTracker.getTotalMessages()).toBe(4);
    // Active users in last 10 seconds
    expect(engagementTracker.getActiveUsers(10000)).toBe(2);
    // Active users in last day
    expect(engagementTracker.getActiveUsers(86400000)).toBe(3);
  });

  test('should handle community growth milestones', () => {
    const getMilestone = (memberCount) => {
      const milestones = [100, 500, 1000, 5000, 10000, 50000, 100000];
      return milestones.find(m => memberCount >= m) || null;
    };

    expect(getMilestone(50)).toBeNull();
    expect(getMilestone(100)).toBe(100);
    expect(getMilestone(750)).toBe(500);
    expect(getMilestone(1500)).toBe(1000);
    expect(getMilestone(100000)).toBe(100000);
  });

  test('should generate community growth report', () => {
    const generateReport = (data) => {
      return {
        platform: data.platform || 'telegram',
        totalMembers: data.members || 0,
        newMembersToday: data.newToday || 0,
        growthRate: data.members > 0 
          ? Math.round((data.newToday / data.members) * 10000) / 100 
          : 0,
        isGrowing: (data.newToday || 0) > 0,
        reportDate: new Date().toISOString().split('T')[0]
      };
    };

    const report = generateReport({
      platform: 'telegram',
      members: 1000,
      newToday: 50
    });

    expect(report.platform).toBe('telegram');
    expect(report.totalMembers).toBe(1000);
    expect(report.newMembersToday).toBe(50);
    expect(report.growthRate).toBe(5);
    expect(report.isGrowing).toBe(true);
    expect(report.reportDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
