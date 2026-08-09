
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

  // SECURITY: Test per verificare che ordini con importo zero non vengano confermati
  test('[SECURITY] checkPendingOrders - non conferma pagamento con importo zero', async () => {
    const mockOrder = {
      id: 2,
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
            amount: 0,
            confirmations: 10,
            tx_hash: 'abc456'
          }]
        }
      }
    });

    await checkPendingOrders();
    // Un pagamento con amount=0 non deve essere confermato
    expect(mockOrder.status).not.toBe('completed');
  });

  // SECURITY: Test per verificare che ordini con conferme insufficienti non vengano completati
  test('[SECURITY] checkPendingOrders - non conferma pagamento con conferme insufficienti', async () => {
    const mockOrder = {
      id: 3,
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
            confirmations: 0,
            tx_hash: 'abc789'
          }]
        }
      }
    });

    await checkPendingOrders();
    // Un pagamento con 0 conferme non deve essere completato
    expect(mockOrder.status).not.toBe('completed');
  });

  // SECURITY: Test per verificare che errori RPC vengano gestiti senza esporre dettagli interni
  test('[SECURITY] checkPendingOrders - gestisce errore RPC senza esporre stack trace', async () => {
    const mockOrder = {
      id: 4,
      moneroAddress: '8B1v...',
      moneroAmount: 0.006,
      status: 'pending',
      save: jest.fn()
    };
    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockRejectedValue(new Error('RPC connection refused'));

    // Non deve lanciare eccezione non gestita
    await expect(checkPendingOrders()).resolves.not.toThrow();
    // Lo stato non deve cambiare in caso di errore RPC
    expect(mockOrder.status).toBe('pending');
  });

  // SECURITY: Test per verificare che un indirizzo wallet non corrispondente non completi l'ordine
  test('[SECURITY] checkPendingOrders - non conferma pagamento con indirizzo non corrispondente', async () => {
    const mockOrder = {
      id: 5,
      moneroAddress: '8B1v_CORRECT...',
      moneroAmount: 0.006,
      status: 'pending',
      save: jest.fn()
    };
    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        result: {
          payments: [{
            address: '8B1v_WRONG_ADDRESS...',
            amount: 6000000000,
            confirmations: 10,
            tx_hash: 'abc_mismatch'
          }]
        }
      }
    });

    await checkPendingOrders();
    // Indirizzo non corrispondente: lo stato non deve diventare 'completed'
    expect(mockOrder.status).not.toBe('completed');
  });

  // SECURITY: Test per verificare che la risposta RPC malformata non causi crash
  test('[SECURITY] checkPendingOrders - gestisce risposta RPC malformata', async () => {
    const mockOrder = {
      id: 6,
      moneroAddress: '8B1v...',
      moneroAmount: 0.006,
      status: 'pending',
      save: jest.fn()
    };
    jest.spyOn(Order, 'findAll').mockResolvedValue([mockOrder]);
    jest.spyOn(axios, 'post').mockResolvedValue({
      data: {
        // Risposta malformata - manca result
        error: { code: -32600, message: 'Invalid Request' }
      }
    });

    await expect(checkPendingOrders()).resolves.not.toThrow();
    expect(mockOrder.status).toBe('pending');
  });
});
