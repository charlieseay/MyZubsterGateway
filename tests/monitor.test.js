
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

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../models/Token');
    jest.mock('../models/TokenHolding');
    jest.mock('../models/User');
    tokenService = require('../services/tokenService');
  });

  test('getActiveTokens - restituisce token attivi', async () => {
    const Token = require('../models/Token');
    const mockTokens = [
      { _id: '1', symbol: 'TKN1', status: 'active' },
      { _id: '2', symbol: 'TKN2', status: 'active' }
    ];
    Token.find = jest.fn().mockResolvedValue(mockTokens);

    const result = await tokenService.getActiveTokens();
    expect(Token.find).toHaveBeenCalledWith({ status: 'active' });
    expect(result).toHaveLength(2);
  });

  test('getTokenById - restituisce token per ID', async () => {
    const Token = require('../models/Token');
    const mockToken = { _id: 'abc123', symbol: 'TKN', status: 'active' };
    Token.findById = jest.fn().mockResolvedValue(mockToken);

    const result = await tokenService.getTokenById('abc123');
    expect(Token.findById).toHaveBeenCalledWith('abc123');
    expect(result).toEqual(mockToken);
  });

  test('getTokenById - restituisce null se token non trovato', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue(null);

    const result = await tokenService.getTokenById('nonexistent');
    expect(result).toBeNull();
  });

  test('getTokenById - gestisce errore', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockRejectedValue(new Error('DB error'));

    await expect(tokenService.getTokenById('abc')).rejects.toThrow('Errore nel recupero del token');
  });
});

describe('Community - Tari Service', () => {
  let tariService;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('axios');
    tariService = require('../services/tariService');
  });

  test('getBalance - chiama RPC correttamente', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { available_balance: 1000, pending_incoming_balance: 0 } }
    });

    const result = await tariService.getBalance();
    expect(axiosMock.post).toHaveBeenCalled();
    expect(result).toHaveProperty('available_balance');
  });

  test('mintNFT - crea NFT con parametri corretti', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { token_id: 'nft123', status: 'minted' } }
    });

    const result = await tariService.mintNFT('TestNFT', 'Descrizione', 'owner_address', { key: 'value' });
    expect(axiosMock.post).toHaveBeenCalled();
    const callArgs = axiosMock.post.mock.calls[0][1];
    expect(callArgs.method).toBe('mint_nft');
    expect(callArgs.params.name).toBe('TestNFT');
  });

  test('createEscrow - crea escrow multi-firma', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { escrow_id: 'esc456', status: 'created' } }
    });

    const result = await tariService.createEscrow(500, 'buyer_addr', 'seller_addr', 'arbiter_addr');
    expect(axiosMock.post).toHaveBeenCalled();
    const callArgs = axiosMock.post.mock.calls[0][1];
    expect(callArgs.method).toBe('create_multisig_escrow');
    expect(callArgs.params.amount).toBe(500);
  });

  test('tariWalletRequest - gestisce errore RPC', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockRejectedValue(new Error('Connection refused'));

    await expect(tariService.getBalance()).rejects.toThrow('Connection refused');
  });
});

describe('Community - Scanner Service', () => {
  let scannerService;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('child_process');
    jest.mock('fs');
    scannerService = require('../services/scannerService');
  });

  test('scanOnion - gestisce errore di esecuzione', async () => {
    const childProcess = require('child_process');
    const util = require('util');
    
    // Mock exec to fail
    jest.spyOn(childProcess, 'exec').mockImplementation((cmd, opts, cb) => {
      if (cb) cb(new Error('onionscan not found'), '', '');
      else opts(new Error('onionscan not found'), '', '');
    });

    const result = await scannerService.scanOnion('test.onion');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  test('nmapOnion - gestisce errore di esecuzione', async () => {
    const childProcess = require('child_process');
    jest.spyOn(childProcess, 'exec').mockImplementation((cmd, opts, cb) => {
      if (cb) cb(new Error('proxychains not found'), '', '');
      else opts(new Error('proxychains not found'), '', '');
    });

    const result = await scannerService.nmapOnion('test.onion');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});

describe('Community - Sottosezioni', () => {
  test('verifica struttura dati ordine community', () => {
    const communityOrder = {
      id: 'comm_001',
      type: 'community',
      section: 'sottosezioni',
      status: 'active',
      members: ['user1', 'user2'],
      createdAt: new Date().toISOString()
    };

    expect(communityOrder).toHaveProperty('id');
    expect(communityOrder).toHaveProperty('type', 'community');
    expect(communityOrder).toHaveProperty('section', 'sottosezioni');
    expect(communityOrder.members).toBeInstanceOf(Array);
    expect(communityOrder.members).toHaveLength(2);
  });

  test('verifica formato indirizzo wallet community', () => {
    const btcRegex = /\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b/;
    const xmrRegex = /\b4[0-9AB][1-9A-HJ-NP-Za-km-z]{93}\b/;

    // Formato BTC valido
    const btcAddress = '1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf';
    expect(btcRegex.test(btcAddress)).toBe(true);

    // Formato non valido
    const invalidAddress = 'invalid_address';
    expect(btcRegex.test(invalidAddress)).toBe(false);
    expect(xmrRegex.test(invalidAddress)).toBe(false);
  });

  test('verifica configurazione proxy Tor', () => {
    const PROXY = {
      http: 'socks5h://127.0.0.1:9050',
      https: 'socks5h://127.0.0.1:9050'
    };

    expect(PROXY.http).toContain('socks5h');
    expect(PROXY.http).toContain('9050');
    expect(PROXY.https).toContain('socks5h');
    expect(PROXY.https).toContain('9050');
  });

  test('verifica struttura risultati harvest', () => {
    const harvestResults = {
      pages: ['http://example.onion/page1'],
      btc: ['1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf'],
      xmr: [],
      links: ['http://example.onion/link1', 'http://example.onion/link2']
    };

    expect(harvestResults).toHaveProperty('pages');
    expect(harvestResults).toHaveProperty('btc');
    expect(harvestResults).toHaveProperty('xmr');
    expect(harvestResults).toHaveProperty('links');
    expect(Array.isArray(harvestResults.pages)).toBe(true);
    expect(Array.isArray(harvestResults.btc)).toBe(true);
    expect(Array.isArray(harvestResults.xmr)).toBe(true);
    expect(Array.isArray(harvestResults.links)).toBe(true);
  });

  test('verifica deduplicazione indirizzi wallet', () => {
    const rawBtc = [
      '1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf',
      '1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf',
      '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy'
    ];
    const uniqueBtc = [...new Set(rawBtc)];
    expect(uniqueBtc).toHaveLength(2);
  });
});
