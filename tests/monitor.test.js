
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

// Community subsections tests - Issue #1009
describe('Community - Token Service', () => {
  let tokenService;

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

  test('getTokenById - token trovato', async () => {
    const Token = require('../models/Token');
    const mockToken = { _id: 'abc123', symbol: 'TKN', status: 'active' };
    Token.findById = jest.fn().mockResolvedValue(mockToken);

    const result = await tokenService.getTokenById('abc123');
    expect(Token.findById).toHaveBeenCalledWith('abc123');
    expect(result).toEqual(mockToken);
  });

  test('getTokenById - token non trovato restituisce null', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue(null);

    const result = await tokenService.getTokenById('nonexistent');
    expect(result).toBeNull();
  });

  test('getTokenById - gestisce errore e lancia eccezione', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockRejectedValue(new Error('DB Error'));

    await expect(tokenService.getTokenById('abc123')).rejects.toThrow('Errore nel recupero del token');
  });

  test('getUserHoldings - restituisce holding utente', async () => {
    const TokenHolding = require('../models/TokenHolding');
    const mockHoldings = [
      { _id: 'h1', user: 'user1', token: { symbol: 'TKN' }, amount: 100 }
    ];
    const populateMock = jest.fn().mockResolvedValue(mockHoldings);
    const populateMock2 = jest.fn().mockReturnValue({ populate: populateMock });
    TokenHolding.find = jest.fn().mockReturnValue({ populate: populateMock2 });

    const result = await tokenService.getUserHoldings('user1');
    expect(TokenHolding.find).toHaveBeenCalledWith({ user: 'user1' });
    expect(result).toEqual(mockHoldings);
  });

  test('createToken - crea token con successo', async () => {
    const Token = require('../models/Token');
    const TokenHolding = require('../models/TokenHolding');
    const User = require('../models/User');

    const mockIssuer = { _id: 'issuer1', username: 'issuer' };
    const mockTokenData = {
      symbol: 'NEWTKN',
      issuer: 'issuer1',
      totalSupply: 1000000,
      tokenPrice: 0.01,
      walletAddress: '0xABC'
    };
    const mockSavedToken = { _id: 'token1', ...mockTokenData, status: 'active' };

    User.findById = jest.fn().mockResolvedValue(mockIssuer);
    Token.findOne = jest.fn().mockResolvedValue(null);
    Token.mockImplementation(() => ({
      ...mockSavedToken,
      save: jest.fn().mockResolvedValue(mockSavedToken)
    }));
    TokenHolding.mockImplementation(() => ({
      save: jest.fn().mockResolvedValue({})
    }));

    const result = await tokenService.createToken(mockTokenData);
    expect(User.findById).toHaveBeenCalledWith('issuer1');
    expect(Token.findOne).toHaveBeenCalledWith({ symbol: 'NEWTKN' });
  });

  test('createToken - lancia errore se issuer non trovato', async () => {
    const User = require('../models/User');
    User.findById = jest.fn().mockResolvedValue(null);

    await expect(tokenService.createToken({ issuer: 'nonexistent', symbol: 'TKN' }))
      .rejects.toThrow('Issuer non trovato');
  });

  test('createToken - lancia errore se simbolo duplicato', async () => {
    const Token = require('../models/Token');
    const User = require('../models/User');

    User.findById = jest.fn().mockResolvedValue({ _id: 'issuer1' });
    Token.findOne = jest.fn().mockResolvedValue({ symbol: 'EXISTING' });

    await expect(tokenService.createToken({ issuer: 'issuer1', symbol: 'EXISTING' }))
      .rejects.toThrow('Simbolo già utilizzato');
  });

  test('purchaseTokens - acquisto token con successo', async () => {
    const Token = require('../models/Token');
    const TokenHolding = require('../models/TokenHolding');

    const mockToken = { _id: 'token1', status: 'active', tokenPrice: 0.01 };
    const mockHolding = { user: 'user1', token: 'token1', amount: 50, save: jest.fn() };

    Token.findById = jest.fn().mockResolvedValue(mockToken);
    TokenHolding.findOne = jest.fn().mockResolvedValue(mockHolding);

    const result = await tokenService.purchaseTokens('user1', 'token1', 10, 'txid123');
    expect(mockHolding.save).toHaveBeenCalled();
    expect(mockHolding.amount).toBe(60);
  });

  test('purchaseTokens - lancia errore se token non trovato', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue(null);

    await expect(tokenService.purchaseTokens('user1', 'nonexistent', 10, 'txid'))
      .rejects.toThrow('Token non trovato');
  });

  test('purchaseTokens - lancia errore se token non attivo', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue({ _id: 'token1', status: 'inactive' });

    await expect(tokenService.purchaseTokens('user1', 'token1', 10, 'txid'))
      .rejects.toThrow('Token non disponibile');
  });

  test('purchaseTokens - crea nuovo holding se non esiste', async () => {
    const Token = require('../models/Token');
    const TokenHolding = require('../models/TokenHolding');

    const mockToken = { _id: 'token1', status: 'active', tokenPrice: 0.01 };
    Token.findById = jest.fn().mockResolvedValue(mockToken);
    TokenHolding.findOne = jest.fn().mockResolvedValue(null);

    const mockNewHolding = { amount: 0, save: jest.fn() };
    TokenHolding.mockImplementation(() => mockNewHolding);

    const result = await tokenService.purchaseTokens('user1', 'token1', 5, 'txid123');
    expect(mockNewHolding.save).toHaveBeenCalled();
    expect(mockNewHolding.amount).toBe(5);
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

  test('getBalance - restituisce saldo wallet', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { available_balance: 1000, pending_incoming_balance: 0 } }
    });

    const result = await tariService.getBalance();
    expect(axiosMock.post).toHaveBeenCalled();
    expect(result).toHaveProperty('available_balance');
  });

  test('mintNFT - crea NFT con successo', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { token_id: 'nft123', status: 'minted' } }
    });

    const result = await tariService.mintNFT('TestNFT', 'Desc', 'owner1', { key: 'value' });
    expect(axiosMock.post).toHaveBeenCalled();
    expect(result).toHaveProperty('token_id');
  });

  test('createEscrow - crea escrow multisig', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { escrow_id: 'escrow123', status: 'created' } }
    });

    const result = await tariService.createEscrow(500, 'buyer1', 'seller1', 'arbiter1');
    expect(axiosMock.post).toHaveBeenCalled();
    expect(result).toHaveProperty('escrow_id');
  });

  test('tariWalletRequest - gestisce errore RPC', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockRejectedValue(new Error('Connection refused'));

    await expect(tariService.getBalance()).rejects.toThrow('Connection refused');
  });

  test('mintNFT - serializza metadata come JSON', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { token_id: 'nft456' } }
    });

    const metadata = { rarity: 'legendary', power: 100 };
    await tariService.mintNFT('LegendaryNFT', 'Rare item', 'owner2', metadata);

    const callArgs = axiosMock.post.mock.calls[0][1];
    expect(callArgs.params.metadata).toBe(JSON.stringify(metadata));
  });

  test('createEscrow - imposta timeout di 7 giorni', async () => {
    const axiosMock = require('axios');
    axiosMock.post = jest.fn().mockResolvedValue({
      data: { result: { escrow_id: 'e1' } }
    });

    await tariService.createEscrow(100, 'b', 's', 'a');

    const callArgs = axiosMock.post.mock.calls[0][1];
    expect(callArgs.params.timeout).toBe(7 * 24 * 60 * 60);
  });
});
