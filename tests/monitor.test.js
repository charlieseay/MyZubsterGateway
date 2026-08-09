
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

// ---- Comunità Ambientale (Community Ambientale) Tests ----
const tokenService = require('../services/tokenService');
const Token = require('../models/Token');
const TokenHolding = require('../models/TokenHolding');
const User = require('../models/User');

jest.mock('../models/Token');
jest.mock('../models/TokenHolding');
jest.mock('../models/User');

describe('Community Ambientale - Token Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getActiveTokens - restituisce token ambientali attivi', async () => {
    const mockTokens = [
      { _id: 'tok1', name: 'EcoToken', symbol: 'ECO', status: 'active', category: 'ambientale' },
      { _id: 'tok2', name: 'GreenCoin', symbol: 'GRN', status: 'active', category: 'ambientale' }
    ];
    Token.find = jest.fn().mockResolvedValue(mockTokens);

    const result = await tokenService.getActiveTokens();

    expect(Token.find).toHaveBeenCalledWith({ status: 'active' });
    expect(result).toHaveLength(2);
    expect(result[0].symbol).toBe('ECO');
    expect(result[1].symbol).toBe('GRN');
  });

  test('getTokenById - recupera token comunità ambientale per ID', async () => {
    const mockToken = {
      _id: 'eco123',
      name: 'Comunità Verde',
      symbol: 'CVE',
      status: 'active',
      category: 'ambientale',
      totalSupply: 100000
    };
    Token.findById = jest.fn().mockResolvedValue(mockToken);

    const result = await tokenService.getTokenById('eco123');

    expect(Token.findById).toHaveBeenCalledWith('eco123');
    expect(result.name).toBe('Comunità Verde');
    expect(result.symbol).toBe('CVE');
  });

  test('getTokenById - restituisce null se token non trovato', async () => {
    Token.findById = jest.fn().mockResolvedValue(null);

    const result = await tokenService.getTokenById('nonexistent');

    expect(result).toBeNull();
  });

  test('createToken - crea token per comunità ambientale', async () => {
    const mockIssuer = { _id: 'user1', username: 'ecoAdmin', email: 'eco@comunita.it' };
    const tokenData = {
      name: 'Token Ambientale Futura',
      symbol: 'TAF',
      totalSupply: 500000,
      tokenPrice: 0.01,
      issuer: 'user1',
      category: 'ambientale',
      walletAddress: '0xEco000000000000000000000000000000000001'
    };

    User.findById = jest.fn().mockResolvedValue(mockIssuer);
    Token.findOne = jest.fn().mockResolvedValue(null);

    const savedToken = { ...tokenData, _id: 'newTok1', status: 'active', createdAt: new Date(), updatedAt: new Date() };
    const mockTokenInstance = {
      ...savedToken,
      save: jest.fn().mockResolvedValue(savedToken)
    };
    Token.mockImplementation(() => mockTokenInstance);

    const mockHoldingInstance = {
      user: 'user1',
      token: 'newTok1',
      amount: 500000,
      save: jest.fn().mockResolvedValue(true)
    };
    TokenHolding.mockImplementation(() => mockHoldingInstance);

    const result = await tokenService.createToken(tokenData);

    expect(User.findById).toHaveBeenCalledWith('user1');
    expect(Token.findOne).toHaveBeenCalledWith({ symbol: 'TAF' });
    expect(mockTokenInstance.save).toHaveBeenCalled();
    expect(mockHoldingInstance.save).toHaveBeenCalled();
    expect(result.symbol).toBe('TAF');
    expect(result.name).toBe('Token Ambientale Futura');
  });

  test('createToken - lancia errore se issuer non esiste', async () => {
    User.findById = jest.fn().mockResolvedValue(null);

    await expect(
      tokenService.createToken({ name: 'Test', symbol: 'TST', issuer: 'invalid' })
    ).rejects.toThrow('Issuer non trovato');
  });

  test('createToken - lancia errore se simbolo già utilizzato', async () => {
    User.findById = jest.fn().mockResolvedValue({ _id: 'user1' });
    Token.findOne = jest.fn().mockResolvedValue({ symbol: 'ECO' });

    await expect(
      tokenService.createToken({ name: 'EcoDup', symbol: 'ECO', issuer: 'user1' })
    ).rejects.toThrow('Simbolo già utilizzato');
  });

  test('getUserHoldings - recupera holdings comunità ambientale per utente', async () => {
    const mockHoldings = [
      {
        _id: 'hold1',
        user: { _id: 'user1', username: 'ecoUser', email: 'user@eco.it' },
        token: { _id: 'tok1', name: 'EcoToken', symbol: 'ECO' },
        amount: 1000,
        lockedAmount: 0
      }
    ];

    const populateMock2 = jest.fn().mockResolvedValue(mockHoldings);
    const populateMock1 = jest.fn().mockReturnValue({ populate: populateMock2 });
    TokenHolding.find = jest.fn().mockReturnValue({ populate: populateMock1 });

    const result = await tokenService.getUserHoldings('user1');

    expect(TokenHolding.find).toHaveBeenCalledWith({ user: 'user1' });
    expect(result).toHaveLength(1);
    expect(result[0].token.symbol).toBe('ECO');
    expect(result[0].amount).toBe(1000);
  });

  test('purchaseTokens - acquisto token ambientale', async () => {
    const mockToken = {
      _id: 'tok1',
      name: 'EcoToken',
      symbol: 'ECO',
      status: 'active',
      tokenPrice: 0.005
    };
    Token.findById = jest.fn().mockResolvedValue(mockToken);

    const mockHolding = {
      user: 'user2',
      token: 'tok1',
      amount: 200,
      lockedAmount: 0,
      save: jest.fn().mockResolvedValue(true)
    };
    TokenHolding.findOne = jest.fn().mockResolvedValue(mockHolding);

    const result = await tokenService.purchaseTokens('user2', 'tok1', 50, 'xmrtx123');

    expect(Token.findById).toHaveBeenCalledWith('tok1');
    expect(TokenHolding.findOne).toHaveBeenCalledWith({ user: 'user2', token: 'tok1' });
    expect(mockHolding.amount).toBe(250);
    expect(mockHolding.save).toHaveBeenCalled();
    expect(result.amount).toBe(250);
  });

  test('purchaseTokens - lancia errore se token non trovato', async () => {
    Token.findById = jest.fn().mockResolvedValue(null);

    await expect(
      tokenService.purchaseTokens('user1', 'badId', 10, 'txhash')
    ).rejects.toThrow('Token non trovato');
  });

  test('purchaseTokens - lancia errore se token non disponibile', async () => {
    Token.findById = jest.fn().mockResolvedValue({
      _id: 'tok1',
      status: 'inactive',
      tokenPrice: 0.01
    });

    await expect(
      tokenService.purchaseTokens('user1', 'tok1', 10, 'txhash')
    ).rejects.toThrow('Token non disponibile');
  });

  test('purchaseTokens - crea nuovo holding se non esiste', async () => {
    const mockToken = {
      _id: 'tok2',
      status: 'active',
      tokenPrice: 0.002
    };
    Token.findById = jest.fn().mockResolvedValue(mockToken);
    TokenHolding.findOne = jest.fn().mockResolvedValue(null);

    const newHolding = {
      user: 'user3',
      token: 'tok2',
      amount: 0,
      lockedAmount: 0,
      purchasePrice: 0.002,
      walletAddress: '0x0000000000000000000000000000000000000000',
      save: jest.fn().mockResolvedValue(true)
    };
    TokenHolding.mockImplementation(() => newHolding);

    const result = await tokenService.purchaseTokens('user3', 'tok2', 100, 'xmrtx456');

    expect(newHolding.amount).toBe(100);
    expect(newHolding.save).toHaveBeenCalled();
  });
});
