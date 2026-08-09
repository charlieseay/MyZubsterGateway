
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

describe('Community Ambientale - Environmental Community Monitoring', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('verifica stato ambientale - nessun ordine attivo', async () => {
    jest.spyOn(Order, 'findAll').mockResolvedValue([]);
    await checkPendingOrders();
    expect(Order.findAll).toHaveBeenCalledWith({ where: { status: 'pending' } });
    expect(Order.findAll).toHaveBeenCalledTimes(1);
  });

  test('monitoraggio comunità - ordine ambientale completato', async () => {
    const mockEnvOrder = {
      id: 42,
      moneroAddress: '4Env...',
      moneroAmount: 0.012,
      status: 'pending',
      category: 'environmental',
      save: jest.fn()
    };

    jest.spyOn(Order, 'findAll').mockResolvedValue([mockEnvOrder]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: [{
            address: '4Env...',
            amount: 12000000000,
            confirmations: 15,
            tx_hash: 'env_tx_abc456'
          }]
        }
      }
    });

    await checkPendingOrders();
    expect(mockEnvOrder.save).toHaveBeenCalled();
    expect(mockEnvOrder.status).toBe('completed');
  });

  test('gestione errore RPC nella comunità ambientale', async () => {
    const mockOrder = {
      id: 99,
      moneroAddress: '4Amb...',
      moneroAmount: 0.003,
      status: 'pending',
      save: jest.fn()
    };

    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockRejectedValue(new Error('RPC connection failed'));

    // Should not throw, should handle error gracefully
    await expect(checkPendingOrders()).resolves.not.toThrow();
  });

  test('verifica multipli ordini community - elaborazione batch', async () => {
    const mockOrders = [
      { id: 1, moneroAddress: '4A1...', moneroAmount: 0.001, status: 'pending', save: jest.fn() },
      { id: 2, moneroAddress: '4A2...', moneroAmount: 0.002, status: 'pending', save: jest.fn() },
      { id: 3, moneroAddress: '4A3...', moneroAmount: 0.003, status: 'pending', save: jest.fn() }
    ];

    jest.spyOn(Order, 'findAll').mockResolvedValue(mockOrders);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: []
        }
      }
    });

    await checkPendingOrders();
    expect(Order.findAll).toHaveBeenCalledTimes(1);
  });
});
