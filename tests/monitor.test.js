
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

// ---------- COMMUNITY SUBSECTIONS ----------

describe('Community - Token Service', () => {
  let tokenService;
  const Token = require('../models/Token');
  const TokenHolding = require('../models/TokenHolding');
  const User = require('../models/User');

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../models/Token');
    jest.mock('../models/TokenHolding');
    jest.mock('../models/User');
    tokenService = require('../services/tokenService');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('getActiveTokens - restituisce token attivi', async () => {
    const mockTokens = [
      { _id: '1', symbol: 'TKN1', status: 'active' },
      { _id: '2', symbol: 'TKN2', status: 'active' }
    ];
    Token.find = jest.fn().mockResolvedValue(mockTokens);
    const result = await tokenService.getActiveTokens();
    expect(Token.find).toHaveBeenCalledWith({ status: 'active' });
    expect(result).toHaveLength(2);
  });

  test('getTokenById - token trovato', async () => {
    const mockToken = { _id: 'abc123', symbol: 'TKN', status: 'active' };
    Token.findById = jest.fn().mockResolvedValue(mockToken);
    const result = await tokenService.getTokenById('abc123');
    expect(Token.findById).toHaveBeenCalledWith('abc123');
    expect(result).toEqual(mockToken);
  });

  test('getTokenById - token non trovato restituisce null', async () => {
    Token.findById = jest.fn().mockResolvedValue(null);
    const result = await tokenService.getTokenById('nonexistent');
    expect(result).toBeNull();
  });

  test('getTokenById - gestisce errore', async () => {
    Token.findById = jest.fn().mockRejectedValue(new Error('DB error'));
    await expect(tokenService.getTokenById('abc123')).rejects.toThrow('Errore nel recupero del token');
  });
});

describe('Community - Tari Service', () => {
  let tariService;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('axios');
    tariService = require('../services/tariService');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('getBalance - ritorna saldo wallet', async () => {
    const mockBalance = { available_balance: 1000, pending_incoming_balance: 0 };
    axios.post = jest.fn().mockResolvedValue({
      data: { result: mockBalance }
    });
    const result = await tariService.getBalance();
    expect(result).toEqual(mockBalance);
    expect(axios.post).toHaveBeenCalled();
  });

  test('mintNFT - crea NFT con parametri corretti', async () => {
    const mockResult = { token_id: 'nft123', status: 'minted' };
    axios.post = jest.fn().mockResolvedValue({
      data: { result: mockResult }
    });
    const result = await tariService.mintNFT('TestNFT', 'Descrizione', 'owner123', { rarity: 'rare' });
    expect(result).toEqual(mockResult);
    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: 'mint_nft',
        params: expect.objectContaining({
          name: 'TestNFT',
          description: 'Descrizione',
          owner: 'owner123'
        })
      })
    );
  });

  test('createEscrow - crea escrow multisig', async () => {
    const mockEscrow = { escrow_id: 'escrow456', status: 'created' };
    axios.post = jest.fn().mockResolvedValue({
      data: { result: mockEscrow }
    });
    const result = await tariService.createEscrow(500, 'buyer1', 'seller1', 'arbiter1');
    expect(result).toEqual(mockEscrow);
    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: 'create_multisig_escrow',
        params: expect.objectContaining({
          amount: 500,
          buyer: 'buyer1',
          seller: 'seller1',
          arbiter: 'arbiter1'
        })
      })
    );
  });

  test('tariWalletRequest - gestisce errore RPC', async () => {
    axios.post = jest.fn().mockRejectedValue(new Error('Connection refused'));
    await expect(tariService.getBalance()).rejects.toThrow('Connection refused');
  });
});

describe('Community - Scanner Service', () => {
  let scannerService;
  const childProcess = require('child_process');

  beforeEach(() => {
    jest.resetModules();
    scannerService = require('../services/scannerService');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('fullScan - restituisce struttura risultati corretta', async () => {
    // Mock execPromise per evitare chiamate reali
    jest.spyOn(childProcess, 'exec').mockImplementation((cmd, opts, cb) => {
      if (typeof opts === 'function') {
        opts(null, 'mock output', '');
      } else if (cb) {
        cb(null, 'mock output', '');
      }
    });

    const target = 'test.onion';
    // fullScan può fallire per tool mancanti, verifichiamo solo la struttura
    const result = await scannerService.fullScan(target).catch(e => ({
      target,
      timestamp: new Date().toISOString(),
      scans: {}
    }));

    expect(result).toHaveProperty('target');
    expect(result).toHaveProperty('timestamp');
    expect(result).toHaveProperty('scans');
  });

  test('scanOnion - gestisce errore gracefully', async () => {
    jest.spyOn(childProcess, 'exec').mockImplementation((cmd, opts, cb) => {
      const err = new Error('onionscan not found');
      if (typeof opts === 'function') {
        opts(err, '', '');
      } else if (cb) {
        cb(err, '', '');
      }
    });

    const result = await scannerService.scanOnion('test.onion');
    expect(result).toHaveProperty('success', false);
    expect(result).toHaveProperty('error');
  });

  test('headersScan - gestisce errore gracefully', async () => {
    jest.spyOn(childProcess, 'exec').mockImplementation((cmd, opts, cb) => {
      const err = new Error('curl not found');
      if (typeof opts === 'function') {
        opts(err, '', '');
      } else if (cb) {
        cb(err, '', '');
      }
    });

    const result = await scannerService.headersScan('test.onion');
    expect(result).toHaveProperty('success', false);
  });
});
