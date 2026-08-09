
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

describe('Token Service - Community Subsections', () => {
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

  test('getTokenById - token non trovato restituisce null', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue(null);

    const result = await tokenService.getTokenById('nonexistent-id');
    expect(result).toBeNull();
  });

  test('getTokenById - token trovato correttamente', async () => {
    const Token = require('../models/Token');
    const mockToken = { _id: '123', symbol: 'TKN', status: 'active' };
    Token.findById = jest.fn().mockResolvedValue(mockToken);

    const result = await tokenService.getTokenById('123');
    expect(result).toEqual(mockToken);
  });

  test('createToken - errore se issuer non esiste', async () => {
    const User = require('../models/User');
    User.findById = jest.fn().mockResolvedValue(null);

    await expect(tokenService.createToken({
      issuer: 'nonexistent',
      symbol: 'TKN',
      totalSupply: 1000
    })).rejects.toThrow('Issuer non trovato');
  });

  test('createToken - errore se simbolo duplicato', async () => {
    const User = require('../models/User');
    const Token = require('../models/Token');

    User.findById = jest.fn().mockResolvedValue({ _id: 'user1' });
    Token.findOne = jest.fn().mockResolvedValue({ symbol: 'DUPLICATE' });

    await expect(tokenService.createToken({
      issuer: 'user1',
      symbol: 'DUPLICATE',
      totalSupply: 1000
    })).rejects.toThrow('Simbolo già utilizzato');
  });

  test('purchaseTokens - errore se token non trovato', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue(null);

    await expect(tokenService.purchaseTokens('user1', 'nonexistent', 10, 'txid'))
      .rejects.toThrow('Token non trovato');
  });

  test('purchaseTokens - errore se token non disponibile', async () => {
    const Token = require('../models/Token');
    Token.findById = jest.fn().mockResolvedValue({ _id: '1', status: 'inactive', tokenPrice: 1 });

    await expect(tokenService.purchaseTokens('user1', '1', 10, 'txid'))
      .rejects.toThrow('Token non disponibile');
  });
});

describe('Tari Service - Community Subsections', () => {
  let tariService;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('axios');
    tariService = require('../services/tariService');
  });

  test('getBalance - chiamata RPC corretta', async () => {
    const axios = require('axios');
    axios.post = jest.fn().mockResolvedValue({
      data: { result: { available_balance: 1000, pending_incoming_balance: 0 } }
    });

    const result = await tariService.getBalance();
    expect(axios.post).toHaveBeenCalled();
    expect(result).toHaveProperty('available_balance');
  });

  test('mintNFT - parametri passati correttamente', async () => {
    const axios = require('axios');
    axios.post = jest.fn().mockResolvedValue({
      data: { result: { token_id: 'nft123' } }
    });

    const result = await tariService.mintNFT('TestNFT', 'Descrizione', 'owner123', { key: 'value' });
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
    expect(result).toHaveProperty('token_id');
  });

  test('createEscrow - parametri escrow corretti', async () => {
    const axios = require('axios');
    axios.post = jest.fn().mockResolvedValue({
      data: { result: { escrow_id: 'escrow456' } }
    });

    const result = await tariService.createEscrow(500, 'buyer1', 'seller1', 'arbiter1');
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
    expect(result).toHaveProperty('escrow_id');
  });

  test('tariWalletRequest - gestisce errore RPC', async () => {
    const axios = require('axios');
    axios.post = jest.fn().mockRejectedValue(new Error('Connection refused'));

    await expect(tariService.getBalance()).rejects.toThrow('Connection refused');
  });
});
