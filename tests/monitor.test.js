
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
  const mockTelegramAPI = (responseData) => {
    axios.get = jest.fn().mockResolvedValue({ data: responseData });
    axios.post = jest.fn().mockResolvedValue({ data: responseData });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should track new community members joining', async () => {
    const mockChatInfo = {
      ok: true,
      result: {
        id: -1001234567890,
        title: 'My Community',
        type: 'supergroup',
        member_count: 1500
      }
    };
    mockTelegramAPI(mockChatInfo);

    const response = await axios.get('https://api.telegram.org/botTOKEN/getChat', {
      params: { chat_id: '@mycommunity' }
    });

    expect(response.data.ok).toBe(true);
    expect(response.data.result.member_count).toBeGreaterThan(0);
    expect(response.data.result.type).toBe('supergroup');
  });

  test('should detect growth when new members join', async () => {
    const initialCount = 1000;
    const updatedCount = 1050;

    const initialData = {
      ok: true,
      result: { member_count: initialCount }
    };
    const updatedData = {
      ok: true,
      result: { member_count: updatedCount }
    };

    axios.get = jest.fn()
      .mockResolvedValueOnce({ data: initialData })
      .mockResolvedValueOnce({ data: updatedData });

    const first = await axios.get('https://api.telegram.org/botTOKEN/getChat');
    const second = await axios.get('https://api.telegram.org/botTOKEN/getChat');

    const growth = second.data.result.member_count - first.data.result.member_count;
    expect(growth).toBe(50);
    expect(growth).toBeGreaterThan(0);
  });

  test('should handle welcome message for new members', async () => {
    const mockSendMessage = {
      ok: true,
      result: {
        message_id: 12345,
        chat: { id: -1001234567890 },
        text: 'Welcome to the community! 🎉'
      }
    };
    mockTelegramAPI(mockSendMessage);

    const response = await axios.post('https://api.telegram.org/botTOKEN/sendMessage', {
      chat_id: -1001234567890,
      text: 'Welcome to the community! 🎉'
    });

    expect(response.data.ok).toBe(true);
    expect(response.data.result.text).toContain('Welcome');
    expect(axios.post).toHaveBeenCalledTimes(1);
  });

  test('should calculate community growth rate', () => {
    const growthData = [
      { date: '2024-01-01', members: 500 },
      { date: '2024-01-07', members: 600 },
      { date: '2024-01-14', members: 750 },
      { date: '2024-01-21', members: 900 }
    ];

    const calculateGrowthRate = (data) => {
      if (data.length < 2) return 0;
      const first = data[0].members;
      const last = data[data.length - 1].members;
      return ((last - first) / first) * 100;
    };

    const growthRate = calculateGrowthRate(growthData);
    expect(growthRate).toBe(80);
    expect(growthRate).toBeGreaterThan(0);
  });

  test('should handle API errors gracefully', async () => {
    axios.get = jest.fn().mockRejectedValue(new Error('Telegram API unavailable'));

    const fetchCommunityStats = async () => {
      try {
        const response = await axios.get('https://api.telegram.org/botTOKEN/getChat');
        return response.data;
      } catch (error) {
        return { ok: false, error: error.message };
      }
    };

    const result = await fetchCommunityStats();
    expect(result.ok).toBe(false);
    expect(result.error).toBe('Telegram API unavailable');
  });

  test('should track member activity metrics', async () => {
    const mockUpdates = {
      ok: true,
      result: [
        {
          update_id: 1001,
          message: {
            from: { id: 111, username: 'user1' },
            chat: { id: -1001234567890 },
            text: 'Hello!'
          }
        },
        {
          update_id: 1002,
          message: {
            from: { id: 222, username: 'user2' },
            chat: { id: -1001234567890 },
            text: 'Hi there!'
          }
        }
      ]
    };
    mockTelegramAPI(mockUpdates);

    const response = await axios.get('https://api.telegram.org/botTOKEN/getUpdates');

    expect(response.data.ok).toBe(true);
    expect(response.data.result).toHaveLength(2);
    expect(response.data.result[0].message.from.username).toBe('user1');
  });

  test('should send community growth announcement', async () => {
    const mockResponse = {
      ok: true,
      result: {
        message_id: 99999,
        text: '🎉 We have reached 2000 members! Thank you for being part of our community!'
      }
    };
    mockTelegramAPI(mockResponse);

    const milestone = 2000;
    const announcementText = `🎉 We have reached ${milestone} members! Thank you for being part of our community!`;

    const response = await axios.post('https://api.telegram.org/botTOKEN/sendMessage', {
      chat_id: -1001234567890,
      text: announcementText,
      parse_mode: 'HTML'
    });

    expect(response.data.ok).toBe(true);
    expect(response.data.result.text).toContain('2000 members');
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('sendMessage'),
      expect.objectContaining({ text: announcementText })
    );
  });
});
