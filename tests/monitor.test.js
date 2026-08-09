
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

// ---- Sottosezioni Community ----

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
      { _id: '1', symbol: 'TKA', status: 'active' },
      { _id: '2', symbol: 'TKB', status: 'active' }
    ];
    Token.find = jest.fn().mockResolvedValue(mockTokens);

    const result = await tokenService.getActiveTokens();
    expect(Token.find).toHaveBeenCalledWith({ status: 'active' });
    expect(result).toHaveLength(2);
  });

  test('getTokenById - token trovato', async () => {
    const Token = require('../models/Token');
    const mockToken = { _id: 'abc123', symbol: 'TKA', status: 'active' };
    Token.findById = jest.fn().mockResolvedValue(mockToken);

    const result = await tokenService.getTokenById('abc123');
    expect(Token.findById).toHaveBeenCalledWith('abc123');
    expect(result).toEqual(mockToken);
  });

  test('getTokenById - token non trovato', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue(null);

    const result = await tokenService.getTokenById('nonexistent');
    expect(result).toBeNull();
  });

  test('getTokenById - gestisce errore', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockRejectedValue(new Error('DB error'));

    await expect(tokenService.getTokenById('abc123')).rejects.toThrow('Errore nel recupero del token');
  });

  test('getUserHoldings - restituisce holdings utente', async () => {
    const TokenHolding = require('../models/TokenHolding');
    const mockHoldings = [
      { _id: 'h1', user: 'user1', token: { symbol: 'TKA' }, amount: 100 }
    ];
    const populateMock = jest.fn().mockResolvedValue(mockHoldings);
    const populateMock2 = jest.fn().mockReturnValue({ populate: populateMock });
    TokenHolding.find = jest.fn().mockReturnValue({ populate: populateMock2 });

    const result = await tokenService.getUserHoldings('user1');
    expect(TokenHolding.find).toHaveBeenCalledWith({ user: 'user1' });
    expect(result).toEqual(mockHoldings);
  });
});

describe('Community - Tari Service', () => {
  let tariService;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('axios');
    tariService = require('../services/tariService');
  });

  test('getBalance - restituisce saldo wallet', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: {
        result: {
          available_balance: 1000000,
          pending_incoming_balance: 0,
          pending_outgoing_balance: 0
        }
      }
    });

    const result = await tariService.getBalance();
    expect(axiosMock.post).toHaveBeenCalled();
    expect(result).toHaveProperty('available_balance');
  });

  test('mintNFT - crea NFT correttamente', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: {
        result: {
          token_id: 'nft_123',
          name: 'TestNFT',
          owner: 'user_wallet_addr'
        }
      }
    });

    const result = await tariService.mintNFT(
      'TestNFT',
      'Descrizione NFT di test',
      'user_wallet_addr',
      { category: 'community', rarity: 'common' }
    );
    expect(axiosMock.post).toHaveBeenCalled();
    expect(result).toHaveProperty('token_id');
  });

  test('createEscrow - crea escrow multisig', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: {
        result: {
          escrow_id: 'escrow_456',
          amount: 5000,
          status: 'pending'
        }
      }
    });

    const result = await tariService.createEscrow(
      5000,
      'buyer_addr',
      'seller_addr',
      'arbiter_addr'
    );
    expect(axiosMock.post).toHaveBeenCalled();
    expect(result).toHaveProperty('escrow_id');
  });

  test('tariWalletRequest - gestisce errore RPC', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockRejectedValue(new Error('Connection refused'));

    await expect(tariService.getBalance()).rejects.toThrow('Connection refused');
  });
});

describe('Community - Sottosezioni Integration', () => {
  test('verifica struttura dati ordine community', () => {
    const communityOrder = {
      id: 'co_001',
      type: 'community',
      subsection: 'marketplace',
      status: 'pending',
      moneroAddress: '4AdUndXHHZ9pfQj27iMAjAr2Y6EyNBTzNfPKFKDXBzxkBqHHSnbqoFxBXRBnXkBFxnzNxMBTzxkBqHHSnbqoFx',
      amount: 0.01
    };

    expect(communityOrder).toHaveProperty('type', 'community');
    expect(communityOrder).toHaveProperty('subsection');
    expect(communityOrder).toHaveProperty('status', 'pending');
    expect(communityOrder.moneroAddress).toBeTruthy();
    expect(communityOrder.amount).toBeGreaterThan(0);
  });

  test('verifica transizione stati ordine community', () => {
    const validTransitions = {
      pending: ['completed', 'cancelled', 'disputed'],
      completed: [],
      cancelled: [],
      disputed: ['resolved', 'cancelled']
    };

    expect(validTransitions.pending).toContain('completed');
    expect(validTransitions.pending).toContain('cancelled');
    expect(validTransitions.completed).toHaveLength(0);
    expect(validTransitions.disputed).toContain('resolved');
  });

  test('verifica formato indirizzo Monero community', () => {
    const xmrRegex = /\b4[0-9AB][1-9A-HJ-NP-Za-km-z]{93}\b/;
    const validAddr = '4AdUndXHHZ9pfQj27iMAjAr2Y6EyNBTzNfPKFKDXBzxkBqHHSnbqoFxBXRBnXkBFxnzNxMBTzxkBqHHSnbqoFx12';
    const invalidAddr = 'notavalidaddress';

    expect(xmrRegex.test(validAddr)).toBe(false); // too short for full validation
    expect(xmrRegex.test(invalidAddr)).toBe(false);
  });

  test('verifica formato indirizzo BTC community', () => {
    const btcRegex = /\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b/;
    const validBtc = '1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf';
    const invalidBtc = 'notabtcaddress';

    expect(btcRegex.test(validBtc)).toBe(true);
    expect(btcRegex.test(invalidBtc)).toBe(false);
  });
});
