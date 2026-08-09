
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

// ---- Community Ambientale (Futura) - Token & Tari Service Tests ----

jest.mock('../models/Token', () => ({
  find: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
}));

jest.mock('../models/TokenHolding', () => ({
  find: jest.fn(),
  findOne: jest.fn(),
}));

jest.mock('../models/User', () => ({
  findById: jest.fn(),
}));

const Token = require('../models/Token');
const TokenHolding = require('../models/TokenHolding');
const User = require('../models/User');

describe('Community Ambientale - Token Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getActiveTokens - restituisce token attivi', async () => {
    const mockTokens = [
      { _id: 'tok1', symbol: 'ECO', name: 'EcoToken', status: 'active' },
      { _id: 'tok2', symbol: 'GREEN', name: 'GreenToken', status: 'active' }
    ];
    Token.find.mockResolvedValue(mockTokens);

    const { getActiveTokens } = require('../services/tokenService');
    const result = await getActiveTokens();

    expect(Token.find).toHaveBeenCalledWith({ status: 'active' });
    expect(result).toHaveLength(2);
    expect(result[0].symbol).toBe('ECO');
  });

  test('getTokenById - restituisce token per ID', async () => {
    const mockToken = { _id: 'tok1', symbol: 'ECO', name: 'EcoToken', status: 'active' };
    Token.findById.mockResolvedValue(mockToken);

    const { getTokenById } = require('../services/tokenService');
    const result = await getTokenById('tok1');

    expect(Token.findById).toHaveBeenCalledWith('tok1');
    expect(result).toEqual(mockToken);
  });

  test('getTokenById - restituisce null se token non trovato', async () => {
    Token.findById.mockResolvedValue(null);

    const { getTokenById } = require('../services/tokenService');
    const result = await getTokenById('nonexistent');

    expect(result).toBeNull();
  });

  test('getUserHoldings - restituisce holdings utente', async () => {
    const mockHoldings = [
      {
        _id: 'h1',
        user: { _id: 'u1', username: 'eco_user', email: 'eco@futura.it' },
        token: { _id: 'tok1', symbol: 'ECO' },
        amount: 100
      }
    ];
    const populateMock = jest.fn().mockReturnThis();
    const populateMock2 = jest.fn().mockResolvedValue(mockHoldings);
    TokenHolding.find.mockReturnValue({
      populate: populateMock,
      populate: populateMock2
    });
    // Chain: find().populate('token').populate('user', ...)
    const chainMock = {
      populate: jest.fn().mockReturnThis(),
    };
    chainMock.populate
      .mockReturnValueOnce({ populate: jest.fn().mockResolvedValue(mockHoldings) });
    TokenHolding.find.mockReturnValue(chainMock);

    const { getUserHoldings } = require('../services/tokenService');
    const result = await getUserHoldings('u1');

    expect(TokenHolding.find).toHaveBeenCalledWith({ user: 'u1' });
    expect(result).toEqual(mockHoldings);
  });

  test('purchaseTokens - acquisto token ambientale', async () => {
    const mockToken = {
      _id: 'tok1',
      symbol: 'ECO',
      status: 'active',
      tokenPrice: 10
    };
    const mockHolding = {
      _id: 'h1',
      user: 'u1',
      token: 'tok1',
      amount: 50,
      lockedAmount: 0,
      purchasePrice: 10,
      walletAddress: '0x0000000000000000000000000000000000000000',
      save: jest.fn().mockResolvedValue(true)
    };

    Token.findById.mockResolvedValue(mockToken);
    TokenHolding.findOne.mockResolvedValue(mockHolding);

    const { purchaseTokens } = require('../services/tokenService');
    const result = await purchaseTokens('u1', 'tok1', 10, 'txid_abc');

    expect(Token.findById).toHaveBeenCalledWith('tok1');
    expect(mockHolding.save).toHaveBeenCalled();
    expect(mockHolding.amount).toBe(60);
  });

  test('purchaseTokens - token non disponibile lancia errore', async () => {
    const mockToken = {
      _id: 'tok2',
      symbol: 'INACTIVE',
      status: 'inactive',
      tokenPrice: 5
    };
    Token.findById.mockResolvedValue(mockToken);

    const { purchaseTokens } = require('../services/tokenService');
    await expect(purchaseTokens('u1', 'tok2', 5, 'txid_xyz'))
      .rejects.toThrow('Token non disponibile');
  });

  test('purchaseTokens - token non trovato lancia errore', async () => {
    Token.findById.mockResolvedValue(null);

    const { purchaseTokens } = require('../services/tokenService');
    await expect(purchaseTokens('u1', 'nonexistent', 1, 'txid'))
      .rejects.toThrow('Token non trovato');
  });
});

describe('Community Ambientale - Tari Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    axios.post.mockReset();
  });

  test('getBalance - recupera saldo wallet Tari', async () => {
    const mockBalance = {
      available_balance: 1000000,
      pending_incoming_balance: 0,
      pending_outgoing_balance: 0
    };
    axios.post.mockResolvedValue({
      data: { result: mockBalance }
    });

    const { getBalance } = require('../services/tariService');
    const result = await getBalance();

    expect(axios.post).toHaveBeenCalled();
    expect(result).toEqual(mockBalance);
  });

  test('mintNFT - crea NFT ambientale', async () => {
    const mockNFTResult = {
      token_id: 'nft_eco_001',
      transaction_id: 'tx_mint_001'
    };
    axios.post.mockResolvedValue({
      data: { result: mockNFTResult }
    });

    const { mintNFT } = require('../services/tariService');
    const result = await mintNFT(
      'EcoNFT #1',
      'Token ambientale comunitario',
      'owner_address_123',
      { type: 'environmental', community: 'Futura Ambientale', co2_offset: 100 }
    );

    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: 'mint_nft',
        params: expect.objectContaining({
          name: 'EcoNFT #1',
          description: 'Token ambientale comunitario',
          owner: 'owner_address_123'
        })
      })
    );
    expect(result).toEqual(mockNFTResult);
  });

  test('createEscrow - crea escrow per transazione comunitaria', async () => {
    const mockEscrowResult = {
      escrow_id: 'escrow_001',
      status: 'pending'
    };
    axios.post.mockResolvedValue({
      data: { result: mockEscrowResult }
    });

    const { createEscrow } = require('../services/tariService');
    const result = await createEscrow(
      500000,
      'buyer_address',
      'seller_address',
      'arbiter_address'
    );

    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: 'create_multisig_escrow',
        params: expect.objectContaining({
          amount: 500000,
          buyer: 'buyer_address',
          seller: 'seller_address',
          arbiter: 'arbiter_address'
        })
      })
    );
    expect(result).toEqual(mockEscrowResult);
  });

  test('getBalance - gestisce errore RPC', async () => {
    axios.post.mockRejectedValue(new Error('Connection refused'));

    const { getBalance } = require('../services/tariService');
    await expect(getBalance()).rejects.toThrow('Connection refused');
  });
});
