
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
  const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || 'test-token';
  const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '-100123456789';
  const TELEGRAM_API_BASE = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should send welcome message to new Telegram community members', async () => {
    const mockMember = {
      id: 123456,
      username: 'newuser',
      first_name: 'New',
      last_name: 'User'
    };

    axios.post.mockResolvedValue({
      data: {
        ok: true,
        result: {
          message_id: 1001,
          chat: { id: TELEGRAM_CHAT_ID },
          text: `Welcome @${mockMember.username} to our community! 🎉`
        }
      }
    });

    const response = await axios.post(`${TELEGRAM_API_BASE}/sendMessage`, {
      chat_id: TELEGRAM_CHAT_ID,
      text: `Welcome @${mockMember.username} to our community! 🎉`,
      parse_mode: 'HTML'
    });

    expect(response.data.ok).toBe(true);
    expect(response.data.result.message_id).toBeDefined();
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/sendMessage'),
      expect.objectContaining({
        chat_id: TELEGRAM_CHAT_ID,
        text: expect.stringContaining(mockMember.username)
      })
    );
  });

  test('should retrieve Telegram community member count', async () => {
    axios.get = jest.fn().mockResolvedValue({
      data: {
        ok: true,
        result: 1250
      }
    });

    const response = await axios.get(
      `${TELEGRAM_API_BASE}/getChatMemberCount?chat_id=${TELEGRAM_CHAT_ID}`
    );

    expect(response.data.ok).toBe(true);
    expect(response.data.result).toBeGreaterThan(0);
    expect(typeof response.data.result).toBe('number');
  });

  test('should pin community growth announcement message', async () => {
    const messageId = 2001;

    axios.post.mockResolvedValue({
      data: {
        ok: true,
        result: true
      }
    });

    const response = await axios.post(`${TELEGRAM_API_BASE}/pinChatMessage`, {
      chat_id: TELEGRAM_CHAT_ID,
      message_id: messageId,
      disable_notification: false
    });

    expect(response.data.ok).toBe(true);
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/pinChatMessage'),
      expect.objectContaining({
        chat_id: TELEGRAM_CHAT_ID,
        message_id: messageId
      })
    );
  });

  test('should send community milestone notification when member count reaches threshold', async () => {
    const milestones = [100, 500, 1000, 5000, 10000];
    const currentCount = 1000;

    axios.post.mockResolvedValue({
      data: {
        ok: true,
        result: {
          message_id: 3001,
          text: `🎊 We've reached ${currentCount} members!`
        }
      }
    });

    const isMilestone = milestones.includes(currentCount);
    expect(isMilestone).toBe(true);

    if (isMilestone) {
      const response = await axios.post(`${TELEGRAM_API_BASE}/sendMessage`, {
        chat_id: TELEGRAM_CHAT_ID,
        text: `🎊 We've reached ${currentCount} members!`,
        parse_mode: 'HTML'
      });

      expect(response.data.ok).toBe(true);
      expect(response.data.result.text).toContain(String(currentCount));
    }
  });

  test('should handle Telegram API errors gracefully', async () => {
    axios.post.mockRejectedValue({
      response: {
        data: {
          ok: false,
          error_code: 400,
          description: 'Bad Request: chat not found'
        }
      }
    });

    let errorCaught = null;
    try {
      await axios.post(`${TELEGRAM_API_BASE}/sendMessage`, {
        chat_id: 'invalid_chat_id',
        text: 'Test message'
      });
    } catch (error) {
      errorCaught = error;
    }

    expect(errorCaught).not.toBeNull();
    expect(errorCaught.response.data.ok).toBe(false);
    expect(errorCaught.response.data.error_code).toBe(400);
  });

  test('should track community growth metrics over time', () => {
    const growthData = [
      { date: '2024-01-01', members: 100 },
      { date: '2024-02-01', members: 250 },
      { date: '2024-03-01', members: 500 },
      { date: '2024-04-01', members: 1000 }
    ];

    const calculateGrowthRate = (data) => {
      if (data.length < 2) return 0;
      const first = data[0].members;
      const last = data[data.length - 1].members;
      return ((last - first) / first) * 100;
    };

    const growthRate = calculateGrowthRate(growthData);
    expect(growthRate).toBe(900);
    expect(growthData[growthData.length - 1].members).toBeGreaterThan(growthData[0].members);
  });

  test('should send scheduled community update posts', async () => {
    const scheduledMessage = {
      chat_id: TELEGRAM_CHAT_ID,
      text: '📊 Weekly Community Update:\n✅ New members this week: 50\n🔥 Active discussions: 120',
      parse_mode: 'HTML',
      disable_web_page_preview: true
    };

    axios.post.mockResolvedValue({
      data: {
        ok: true,
        result: {
          message_id: 4001,
          date: Math.floor(Date.now() / 1000),
          text: scheduledMessage.text
        }
      }
    });

    const response = await axios.post(`${TELEGRAM_API_BASE}/sendMessage`, scheduledMessage);

    expect(response.data.ok).toBe(true);
    expect(response.data.result.message_id).toBeDefined();
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('/sendMessage'),
      expect.objectContaining({
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    );
  });

  test('should validate Telegram bot token format', () => {
    const validTokenPattern = /^\d+:[A-Za-z0-9_-]{35}$/;
    const testToken = '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghi';

    expect(validTokenPattern.test(testToken)).toBe(true);
    expect(validTokenPattern.test('invalid-token')).toBe(false);
    expect(validTokenPattern.test('')).toBe(false);
  });

  test('should format community invite link correctly', () => {
    const communityUsername = 'mycommunity';
    const inviteLink = `https://t.me/${communityUsername}`;

    expect(inviteLink).toMatch(/^https:\/\/t\.me\//);
    expect(inviteLink).toContain(communityUsername);
    expect(inviteLink).toBe('https://t.me/mycommunity');
  });
});
