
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
  let Token;
  let TokenHolding;
  let User;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../models/Token');
    jest.mock('../models/TokenHolding');
    jest.mock('../models/User');
    Token = require('../models/Token');
    TokenHolding = require('../models/TokenHolding');
    User = require('../models/User');
    tokenService = require('../services/tokenService');
  });

  test('getActiveTokens - restituisce token attivi', async () => {
    const mockTokens = [{ _id: '1', symbol: 'TKN', status: 'active' }];
    Token.find = jest.fn().mockResolvedValue(mockTokens);
    const result = await tokenService.getActiveTokens();
    expect(Token.find).toHaveBeenCalledWith({ status: 'active' });
    expect(result).toEqual(mockTokens);
  });

  test('getTokenById - token trovato', async () => {
    const mockToken = { _id: '123', symbol: 'TKN', name: 'TestToken' };
    Token.findById = jest.fn().mockResolvedValue(mockToken);
    const result = await tokenService.getTokenById('123');
    expect(Token.findById).toHaveBeenCalledWith('123');
    expect(result).toEqual(mockToken);
  });

  test('getTokenById - token non trovato restituisce null', async () => {
    Token.findById = jest.fn().mockResolvedValue(null);
    const result = await tokenService.getTokenById('nonexistent');
    expect(result).toBeNull();
  });

  test('getTokenById - gestisce errore', async () => {
    Token.findById = jest.fn().mockRejectedValue(new Error('DB error'));
    await expect(tokenService.getTokenById('123')).rejects.toThrow('Errore nel recupero del token');
  });

  test('getUserHoldings - restituisce holdings utente', async () => {
    const mockHoldings = [{ token: { symbol: 'TKN' }, amount: 100 }];
    const populateMock = jest.fn().mockReturnThis();
    const secondPopulateMock = jest.fn().mockResolvedValue(mockHoldings);
    TokenHolding.find = jest.fn().mockReturnValue({
      populate: populateMock,
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockHoldings)
      })
    });
    const result = await tokenService.getUserHoldings('user123');
    expect(TokenHolding.find).toHaveBeenCalledWith({ user: 'user123' });
    expect(result).toEqual(mockHoldings);
  });

  test('createToken - crea token con successo', async () => {
    const mockIssuer = { _id: 'issuer1', username: 'issuer' };
    const mockTokenData = {
      symbol: 'NEWTKN',
      name: 'New Token',
      issuer: 'issuer1',
      totalSupply: 1000000,
      tokenPrice: 0.01,
      walletAddress: '0x1234'
    };
    const mockSavedToken = { _id: 'token1', ...mockTokenData, status: 'active' };
    
    User.findById = jest.fn().mockResolvedValue(mockIssuer);
    Token.findOne = jest.fn().mockResolvedValue(null);
    
    const mockTokenInstance = {
      ...mockSavedToken,
      save: jest.fn().mockResolvedValue(mockSavedToken),
      _id: 'token1'
    };
    Token.mockImplementation(() => mockTokenInstance);
    
    const mockHoldingInstance = {
      save: jest.fn().mockResolvedValue({})
    };
    TokenHolding.mockImplementation(() => mockHoldingInstance);

    const result = await tokenService.createToken(mockTokenData);
    expect(User.findById).toHaveBeenCalledWith('issuer1');
    expect(Token.findOne).toHaveBeenCalledWith({ symbol: 'NEWTKN' });
    expect(mockTokenInstance.save).toHaveBeenCalled();
    expect(mockHoldingInstance.save).toHaveBeenCalled();
  });

  test('createToken - errore se issuer non trovato', async () => {
    User.findById = jest.fn().mockResolvedValue(null);
    await expect(tokenService.createToken({ issuer: 'nonexistent', symbol: 'TKN' }))
      .rejects.toThrow('Issuer non trovato');
  });

  test('createToken - errore se simbolo duplicato', async () => {
    User.findById = jest.fn().mockResolvedValue({ _id: 'issuer1' });
    Token.findOne = jest.fn().mockResolvedValue({ symbol: 'EXISTING' });
    await expect(tokenService.createToken({ issuer: 'issuer1', symbol: 'EXISTING' }))
      .rejects.toThrow('Simbolo già utilizzato');
  });

  test('purchaseTokens - acquisto token con successo', async () => {
    const mockToken = { _id: 'token1', status: 'active', tokenPrice: 0.01 };
    const mockHolding = { amount: 50, save: jest.fn().mockResolvedValue({}) };
    
    Token.findById = jest.fn().mockResolvedValue(mockToken);
    TokenHolding.findOne = jest.fn().mockResolvedValue(mockHolding);

    const result = await tokenService.purchaseTokens('user1', 'token1', 100, 'txid123');
    expect(mockHolding.amount).toBe(150);
    expect(mockHolding.save).toHaveBeenCalled();
  });

  test('purchaseTokens - errore se token non trovato', async () => {
    Token.findById = jest.fn().mockResolvedValue(null);
    await expect(tokenService.purchaseTokens('user1', 'nonexistent', 100, 'txid'))
      .rejects.toThrow('Token non trovato');
  });

  test('purchaseTokens - errore se token non disponibile', async () => {
    Token.findById = jest.fn().mockResolvedValue({ _id: 'token1', status: 'inactive' });
    await expect(tokenService.purchaseTokens('user1', 'token1', 100, 'txid'))
      .rejects.toThrow('Token non disponibile');
  });

  test('purchaseTokens - crea nuovo holding se non esiste', async () => {
    const mockToken = { _id: 'token1', status: 'active', tokenPrice: 0.01 };
    TokenHolding.findOne = jest.fn().mockResolvedValue(null);
    Token.findById = jest.fn().mockResolvedValue(mockToken);
    
    const mockNewHolding = { amount: 0, save: jest.fn().mockResolvedValue({}) };
    TokenHolding.mockImplementation(() => mockNewHolding);

    const result = await tokenService.purchaseTokens('user1', 'token1', 50, 'txid123');
    expect(mockNewHolding.amount).toBe(50);
    expect(mockNewHolding.save).toHaveBeenCalled();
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
    const mockBalance = { available_balance: 1000, pending_incoming_balance: 0 };
    axios.post.mockResolvedValue({ data: { result: mockBalance } });
    const result = await tariService.getBalance();
    expect(axios.post).toHaveBeenCalled();
    expect(result).toEqual(mockBalance);
  });

  test('mintNFT - crea NFT con successo', async () => {
    const mockResult = { token_id: 'nft123', status: 'minted' };
    axios.post.mockResolvedValue({ data: { result: mockResult } });
    const result = await tariService.mintNFT('TestNFT', 'A test NFT', 'owner1', { rarity: 'rare' });
    expect(axios.post).toHaveBeenCalled();
    const callArgs = axios.post.mock.calls[0][1];
    expect(callArgs.method).toBe('mint_nft');
    expect(callArgs.params.name).toBe('TestNFT');
    expect(callArgs.params.owner).toBe('owner1');
    expect(result).toEqual(mockResult);
  });

  test('createEscrow - crea escrow con successo', async () => {
    const mockEscrow = { escrow_id: 'escrow123', status: 'created' };
    axios.post.mockResolvedValue({ data: { result: mockEscrow } });
    const result = await tariService.createEscrow(500, 'buyer1', 'seller1', 'arbiter1');
    expect(axios.post).toHaveBeenCalled();
    const callArgs = axios.post.mock.calls[0][1];
    expect(callArgs.method).toBe('create_multisig_escrow');
    expect(callArgs.params.amount).toBe(500);
    expect(callArgs.params.buyer).toBe('buyer1');
    expect(callArgs.params.seller).toBe('seller1');
    expect(callArgs.params.arbiter).toBe('arbiter1');
    expect(result).toEqual(mockEscrow);
  });

  test('getBalance - gestisce errore RPC', async () => {
    axios.post.mockRejectedValue(new Error('Connection refused'));
    await expect(tariService.getBalance()).rejects.toThrow('Connection refused');
  });

  test('mintNFT - serializza metadata come JSON', async () => {
    const mockResult = { token_id: 'nft456' };
    axios.post.mockResolvedValue({ data: { result: mockResult } });
    const metadata = { type: 'artwork', edition: 1 };
    await tariService.mintNFT('ArtNFT', 'Art piece', 'artist1', metadata);
    const callArgs = axios.post.mock.calls[0][1];
    expect(callArgs.params.metadata).toBe(JSON.stringify(metadata));
  });

  test('createEscrow - timeout impostato a 7 giorni', async () => {
    axios.post.mockResolvedValue({ data: { result: {} } });
    await tariService.createEscrow(100, 'b', 's', 'a');
    const callArgs = axios.post.mock.calls[0][1];
    expect(callArgs.params.timeout).toBe(7 * 24 * 60 * 60);
  });
});
