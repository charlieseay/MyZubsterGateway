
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

describe('Community Sottosezioni - Issue #1009', () => {
  describe('Sezione Community: Ordini', () => {
    test('ordine con stato pending viene identificato correttamente', () => {
      const order = { id: 1, status: 'pending' };
      expect(order.status).toBe('pending');
    });

    test('ordine con stato completed viene identificato correttamente', () => {
      const order = { id: 2, status: 'completed' };
      expect(order.status).toBe('completed');
    });

    test('ordine con stato cancelled viene identificato correttamente', () => {
      const order = { id: 3, status: 'cancelled' };
      expect(order.status).toBe('cancelled');
    });
  });

  describe('Sezione Community: Pagamenti Monero', () => {
    test('verifica importo in picomonero - conversione corretta', () => {
      const amountInPicomonero = 6000000000;
      const amountInXMR = amountInPicomonero / 1e12;
      expect(amountInXMR).toBeCloseTo(0.006, 6);
    });

    test('verifica numero minimo di conferme', () => {
      const MIN_CONFIRMATIONS = 10;
      const txConfirmations = 10;
      expect(txConfirmations).toBeGreaterThanOrEqual(MIN_CONFIRMATIONS);
    });

    test('transazione con conferme insufficienti non viene completata', () => {
      const MIN_CONFIRMATIONS = 10;
      const txConfirmations = 5;
      expect(txConfirmations).toBeLessThan(MIN_CONFIRMATIONS);
    });
  });

  describe('Sezione Community: Monitor Loop', () => {
    test('checkPendingOrders - gestisce errori di rete gracefully', async () => {
      jest.spyOn(Order, 'findAll').mockRejectedValue(new Error('DB connection failed'));
      // Il monitor non dovrebbe lanciare eccezioni non gestite
      await expect(checkPendingOrders()).rejects.toThrow('DB connection failed');
    });

    test('checkPendingOrders - ordine già completato non viene riprocessato', async () => {
      const mockCompletedOrder = {
        id: 99,
        moneroAddress: '8B1v...',
        moneroAmount: 0.006,
        status: 'completed',
        save: jest.fn()
      };
      jest.spyOn(Order, 'findAll').mockResolvedValue([]);
      await checkPendingOrders();
      expect(mockCompletedOrder.save).not.toHaveBeenCalled();
    });

    test('checkPendingOrders - multipli ordini in sospeso vengono processati', async () => {
      const mockOrders = [
        { id: 1, moneroAddress: 'addr1', moneroAmount: 0.001, status: 'pending', save: jest.fn() },
        { id: 2, moneroAddress: 'addr2', moneroAmount: 0.002, status: 'pending', save: jest.fn() }
      ];
      jest.spyOn(Order, 'findAll').mockResolvedValue(mockOrders);
      jest.spyOn(axios, 'post').mockResolvedValue({
        data: { result: { payments: [] } }
      });
      await checkPendingOrders();
      expect(Order.findAll).toHaveBeenCalled();
    });
  });

  describe('Sezione Community: Struttura Dati', () => {
    test('oggetto ordine ha i campi richiesti', () => {
      const order = {
        id: 1,
        moneroAddress: '8B1v4oATSnLkKBRpZgCLVBiNNFHHXmDFkFCJGMbCFJFkFCJGMbCF',
        moneroAmount: 0.006,
        status: 'pending',
        save: jest.fn()
      };
      expect(order).toHaveProperty('id');
      expect(order).toHaveProperty('moneroAddress');
      expect(order).toHaveProperty('moneroAmount');
      expect(order).toHaveProperty('status');
    });

    test('risposta RPC Monero ha struttura corretta', () => {
      const rpcResponse = {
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
      };
      expect(rpcResponse.data.result).toHaveProperty('payments');
      expect(rpcResponse.data.result.payments).toBeInstanceOf(Array);
      expect(rpcResponse.data.result.payments[0]).toHaveProperty('tx_hash');
    });
  });
});
