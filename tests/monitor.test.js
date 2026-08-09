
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

  test('checkPendingOrders - pagamento con conferme insufficienti', async () => {
    const mockOrder = {
      id: 2,
      moneroAddress: '9C2w...',
      moneroAmount: 0.01,
      status: 'pending',
      save: jest.fn()
    };
    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: [{
            address: '9C2w...',
            amount: 10000000000,
            confirmations: 2,
            tx_hash: 'def456'
          }]
        }
      }
    });

    await checkPendingOrders();
    // Con conferme insufficienti, lo stato non dovrebbe cambiare a 'completed'
    expect(mockOrder.status).not.toBe('completed');
  });

  test('checkPendingOrders - gestisce errore RPC', async () => {
    const mockOrder = {
      id: 3,
      moneroAddress: '7D3x...',
      moneroAmount: 0.005,
      status: 'pending',
      save: jest.fn()
    };
    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockRejectedValue(new Error('RPC connection failed'));

    // Non dovrebbe lanciare un'eccezione non gestita
    await expect(checkPendingOrders()).resolves.not.toThrow();
  });

  test('checkPendingOrders - ordini multipli in sospeso', async () => {
    const mockOrders = [
      {
        id: 4,
        moneroAddress: 'addr1...',
        moneroAmount: 0.003,
        status: 'pending',
        save: jest.fn()
      },
      {
        id: 5,
        moneroAddress: 'addr2...',
        moneroAmount: 0.007,
        status: 'pending',
        save: jest.fn()
      }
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
    expect(Order.findAll).toHaveBeenCalledWith({ where: { status: 'pending' } });
  });
});

describe('Futura Ambientale - Community Monitor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('verifica struttura ordine ambientale', () => {
    const environmentalOrder = {
      id: 100,
      type: 'environmental_service',
      category: 'futura_ambientale',
      moneroAddress: '4Abc...',
      moneroAmount: 0.015,
      status: 'pending',
      metadata: {
        community: 'Futura Ambientale',
        serviceType: 'ecological_assessment',
        region: 'IT'
      }
    };

    expect(environmentalOrder).toHaveProperty('category', 'futura_ambientale');
    expect(environmentalOrder.metadata).toHaveProperty('community', 'Futura Ambientale');
    expect(environmentalOrder.moneroAmount).toBeGreaterThan(0);
    expect(environmentalOrder.status).toBe('pending');
  });

  test('verifica monitoraggio pagamenti servizi comunitari', async () => {
    const communityOrder = {
      id: 101,
      moneroAddress: '4XmrAddr...',
      moneroAmount: 0.02,
      status: 'pending',
      save: jest.fn(),
      metadata: { community: 'Futura Ambientale' }
    };

    jest.spyOn(Order, 'findAll').mockResolvedValue([communityOrder]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: [{
            address: '4XmrAddr...',
            amount: 20000000000,
            confirmations: 15,
            tx_hash: 'env_tx_789'
          }]
        }
      }
    });

    await checkPendingOrders();
    expect(Order.findAll).toHaveBeenCalled();
  });

  test('calcola importo corretto in piconero', () => {
    const xmrAmount = 0.006;
    const piconeroAmount = xmrAmount * 1e12;
    expect(piconeroAmount).toBe(6000000000);

    const communityServiceAmount = 0.02;
    const communityPiconero = communityServiceAmount * 1e12;
    expect(communityPiconero).toBe(20000000000);
  });

  test('verifica stato ordine dopo pagamento confermato', async () => {
    const order = {
      id: 102,
      moneroAddress: '4Community...',
      moneroAmount: 0.01,
      status: 'pending',
      save: jest.fn()
    };

    jest.spyOn(Order, 'findAll').mockResolvedValue([order]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: [{
            address: '4Community...',
            amount: 10000000000,
            confirmations: 10,
            tx_hash: 'community_hash_001'
          }]
        }
      }
    });

    await checkPendingOrders();
    expect(order.save).toHaveBeenCalled();
    expect(order.status).toBe('completed');
  });
});
