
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

// Community Ambientale - Token Service Tests (Issue #1030)
jest.mock('../models/Token');
jest.mock('../models/TokenHolding');
jest.mock('../models/User');

const Token = require('../models/Token');
const TokenHolding = require('../models/TokenHolding');
const User = require('../models/User');
const tokenService = require('../services/tokenService');

describe('Community Ambientale - Token Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getActiveTokens', () => {
    test('dovrebbe restituire i token ambientali attivi', async () => {
      const mockTokens = [
        { _id: 'tok1', symbol: 'ECO', name: 'EcoToken Ambientale', status: 'active' },
        { _id: 'tok2', symbol: 'GRN', name: 'GreenCommunity Token', status: 'active' }
      ];
      Token.find = jest.fn().mockResolvedValue(mockTokens);

      const result = await tokenService.getActiveTokens();

      expect(Token.find).toHaveBeenCalledWith({ status: 'active' });
      expect(result).toHaveLength(2);
      expect(result[0].symbol).toBe('ECO');
    });

    test('dovrebbe restituire array vuoto se nessun token attivo', async () => {
      Token.find = jest.fn().mockResolvedValue([]);

      const result = await tokenService.getActiveTokens();

      expect(result).toHaveLength(0);
    });
  });

  describe('getTokenById', () => {
    test('dovrebbe trovare un token per ID', async () => {
      const mockToken = { _id: 'tok1', symbol: 'ECO', name: 'EcoToken', status: 'active' };
      Token.findById = jest.fn().mockResolvedValue(mockToken);

      const result = await tokenService.getTokenById('tok1');

      expect(Token.findById).toHaveBeenCalledWith('tok1');
      expect(result.symbol).toBe('ECO');
    });

    test('dovrebbe restituire null se token non trovato', async () => {
      Token.findById = jest.fn().mockResolvedValue(null);

      const result = await tokenService.getTokenById('nonexistent');

      expect(result).toBeNull();
    });

    test('dovrebbe gestire errori nel recupero token', async () => {
      Token.findById = jest.fn().mockRejectedValue(new Error('DB error'));

      await expect(tokenService.getTokenById('tok1')).rejects.toThrow('Errore nel recupero del token');
    });
  });

  describe('createToken - Community Ambientale', () => {
    test('dovrebbe creare un token ambientale comunitario', async () => {
      const tokenData = {
        name: 'Futura Ambientale Token',
        symbol: 'FUTURA',
        totalSupply: 1000000,
        tokenPrice: 0.01,
        issuer: 'user123',
        description: 'Token per la community ambientale futura',
        walletAddress: '0xABCDEF1234567890'
      };

      const mockIssuer = { _id: 'user123', username: 'ambientalista' };
      const mockToken = { 
        _id: 'newTok1', 
        ...tokenData, 
        status: 'active',
        save: jest.fn().mockResolvedValue(true)
      };
      const mockHolding = {
        save: jest.fn().mockResolvedValue(true)
      };

      User.findById = jest.fn().mockResolvedValue(mockIssuer);
      Token.findOne = jest.fn().mockResolvedValue(null);
      Token.mockImplementation(() => mockToken);
      TokenHolding.mockImplementation(() => mockHolding);

      const result = await tokenService.createToken(tokenData);

      expect(User.findById).toHaveBeenCalledWith('user123');
      expect(Token.findOne).toHaveBeenCalledWith({ symbol: 'FUTURA' });
      expect(mockToken.save).toHaveBeenCalled();
      expect(mockHolding.save).toHaveBeenCalled();
    });

    test('dovrebbe rifiutare creazione se issuer non esiste', async () => {
      User.findById = jest.fn().mockResolvedValue(null);

      await expect(tokenService.createToken({
        symbol: 'TEST',
        issuer: 'nonexistent'
      })).rejects.toThrow('Issuer non trovato');
    });

    test('dovrebbe rifiutare simbolo duplicato', async () => {
      User.findById = jest.fn().mockResolvedValue({ _id: 'user1' });
      Token.findOne = jest.fn().mockResolvedValue({ symbol: 'FUTURA' });

      await expect(tokenService.createToken({
        symbol: 'FUTURA',
        issuer: 'user1'
      })).rejects.toThrow('Simbolo già utilizzato');
    });
  });

  describe('purchaseTokens - Community Ambientale', () => {
    test('dovrebbe permettere acquisto token ambientali', async () => {
      const mockToken = { 
        _id: 'tok1', 
        symbol: 'ECO', 
        status: 'active', 
        tokenPrice: 0.005 
      };
      const mockHolding = {
        user: 'buyer1',
        token: 'tok1',
        amount: 100,
        lockedAmount: 0,
        save: jest.fn().mockResolvedValue(true)
      };

      Token.findById = jest.fn().mockResolvedValue(mockToken);
      TokenHolding.findOne = jest.fn().mockResolvedValue(mockHolding);

      const result = await tokenService.purchaseTokens('buyer1', 'tok1', 50, 'xmrtx123');

      expect(mockHolding.save).toHaveBeenCalled();
      expect(mockHolding.amount).toBe(150);
    });

    test('dovrebbe creare nuova holding se non esiste', async () => {
      const mockToken = { 
        _id: 'tok1', 
        symbol: 'ECO', 
        status: 'active', 
        tokenPrice: 0.005 
      };
      const mockNewHolding = {
        amount: 0,
        save: jest.fn().mockResolvedValue(true)
      };

      Token.findById = jest.fn().mockResolvedValue(mockToken);
      TokenHolding.findOne = jest.fn().mockResolvedValue(null);
      TokenHolding.mockImplementation(() => mockNewHolding);

      const result = await tokenService.purchaseTokens('newbuyer', 'tok1', 25, 'xmrtx456');

      expect(mockNewHolding.save).toHaveBeenCalled();
      expect(mockNewHolding.amount).toBe(25);
    });

    test('dovrebbe rifiutare acquisto se token non disponibile', async () => {
      Token.findById = jest.fn().mockResolvedValue({ 
        _id: 'tok1', 
        status: 'inactive' 
      });

      await expect(
        tokenService.purchaseTokens('buyer1', 'tok1', 10, 'xmrtx789')
      ).rejects.toThrow('Token non disponibile');
    });

    test('dovrebbe rifiutare acquisto se token non trovato', async () => {
      Token.findById = jest.fn().mockResolvedValue(null);

      await expect(
        tokenService.purchaseTokens('buyer1', 'nonexistent', 10, 'xmrtx000')
      ).rejects.toThrow('Token non trovato');
    });
  });

  describe('getUserHoldings - Community Ambientale', () => {
    test('dovrebbe restituire le holding di un utente della community', async () => {
      const mockHoldings = [
        { 
          token: { symbol: 'ECO', name: 'EcoToken' }, 
          user: { username: 'member1', email: 'member1@futura.eco' },
          amount: 500
        }
      ];

      const mockPopulate = jest.fn().mockReturnThis();
      TokenHolding.find = jest.fn().mockReturnValue({
        populate: mockPopulate.mockReturnValueOnce({
          populate: jest.fn().mockResolvedValue(mockHoldings)
        })
      });

      const result = await tokenService.getUserHoldings('user123');

      expect(TokenHolding.find).toHaveBeenCalledWith({ user: 'user123' });
      expect(result).toHaveLength(1);
      expect(result[0].amount).toBe(500);
    });
  });
});
