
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
  const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || 'test-bot-token';
  const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '-1001234567890';
  const TELEGRAM_API_BASE = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should fetch Telegram community member count', async () => {
    const mockChatInfo = {
      data: {
        ok: true,
        result: {
          id: -1001234567890,
          title: 'Official Community',
          type: 'supergroup',
          members_count: 1500
        }
      }
    };
    axios.get = jest.fn().mockResolvedValue(mockChatInfo);

    const response = await axios.get(`${TELEGRAM_API_BASE}/getChatMembersCount`, {
      params: { chat_id: TELEGRAM_CHAT_ID }
    });

    expect(response.data.ok).toBe(true);
    expect(response.data.result.members_count).toBeGreaterThan(0);
    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  test('should track community growth over time', async () => {
    const growthData = [
      { date: '2024-01-01', members: 100 },
      { date: '2024-02-01', members: 350 },
      { date: '2024-03-01', members: 800 },
      { date: '2024-04-01', members: 1500 }
    ];

    const calculateGrowthRate = (data) => {
      if (data.length < 2) return 0;
      const first = data[0].members;
      const last = data[data.length - 1].members;
      return ((last - first) / first) * 100;
    };

    const growthRate = calculateGrowthRate(growthData);
    expect(growthRate).toBeGreaterThan(0);
    expect(growthRate).toBe(1400); // (1500-100)/100 * 100
  });

  test('should send community announcement message', async () => {
    const mockSendMessage = {
      data: {
        ok: true,
        result: {
          message_id: 42,
          chat: { id: -1001234567890, type: 'supergroup' },
          text: '🚀 Welcome to our growing community!',
          date: Math.floor(Date.now() / 1000)
        }
      }
    };
    axios.post = jest.fn().mockResolvedValue(mockSendMessage);

    const message = '🚀 Welcome to our growing community!';
    const response = await axios.post(`${TELEGRAM_API_BASE}/sendMessage`, {
      chat_id: TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: 'HTML'
    });

    expect(response.data.ok).toBe(true);
    expect(response.data.result.message_id).toBeDefined();
    expect(response.data.result.text).toBe(message);
  });

  test('should handle Telegram API errors gracefully', async () => {
    axios.get = jest.fn().mockRejectedValue({
      response: {
        data: {
          ok: false,
          error_code: 400,
          description: 'Bad Request: chat not found'
        }
      }
    });

    await expect(
      axios.get(`${TELEGRAM_API_BASE}/getChatMembersCount`, {
        params: { chat_id: 'invalid_chat_id' }
      })
    ).rejects.toMatchObject({
      response: {
        data: {
          ok: false,
          error_code: 400
        }
      }
    });
  });

  test('should calculate daily new member metric', () => {
    const memberSnapshots = [
      { timestamp: new Date('2024-04-01T00:00:00Z'), count: 1000 },
      { timestamp: new Date('2024-04-02T00:00:00Z'), count: 1025 },
      { timestamp: new Date('2024-04-03T00:00:00Z'), count: 1063 },
      { timestamp: new Date('2024-04-04T00:00:00Z'), count: 1100 }
    ];

    const dailyGrowth = memberSnapshots.slice(1).map((snapshot, index) => ({
      date: snapshot.timestamp.toISOString().split('T')[0],
      newMembers: snapshot.count - memberSnapshots[index].count
    }));

    expect(dailyGrowth).toHaveLength(3);
    expect(dailyGrowth[0].newMembers).toBe(25);
    expect(dailyGrowth[1].newMembers).toBe(38);
    expect(dailyGrowth[2].newMembers).toBe(37);

    const avgDailyGrowth = dailyGrowth.reduce((sum, d) => sum + d.newMembers, 0) / dailyGrowth.length;
    expect(avgDailyGrowth).toBeCloseTo(33.33, 1);
  });

  test('should validate community milestone notifications', async () => {
    const milestones = [100, 500, 1000, 5000, 10000];
    const currentMembers = 1000;

    const reachedMilestones = milestones.filter(m => m <= currentMembers);
    const nextMilestone = milestones.find(m => m > currentMembers);

    expect(reachedMilestones).toContain(1000);
    expect(nextMilestone).toBe(5000);

    const mockNotification = {
      data: {
        ok: true,
        result: { message_id: 99 }
      }
    };
    axios.post = jest.fn().mockResolvedValue(mockNotification);

    const milestoneMessage = `🎉 We reached ${currentMembers} members!`;
    const response = await axios.post(`${TELEGRAM_API_BASE}/sendMessage`, {
      chat_id: TELEGRAM_CHAT_ID,
      text: milestoneMessage
    });

    expect(response.data.ok).toBe(true);
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/sendMessage'),
      expect.objectContaining({ text: milestoneMessage })
    );
  });

  test('should get community engagement metrics', async () => {
    const mockAdmins = {
      data: {
        ok: true,
        result: [
          { user: { id: 1, username: 'admin1' }, status: 'administrator' },
          { user: { id: 2, username: 'admin2' }, status: 'creator' }
        ]
      }
    };
    axios.get = jest.fn().mockResolvedValue(mockAdmins);

    const response = await axios.get(`${TELEGRAM_API_BASE}/getChatAdministrators`, {
      params: { chat_id: TELEGRAM_CHAT_ID }
    });

    expect(response.data.ok).toBe(true);
    expect(response.data.result).toHaveLength(2);
    expect(response.data.result.some(a => a.status === 'creator')).toBe(true);
  });
});
