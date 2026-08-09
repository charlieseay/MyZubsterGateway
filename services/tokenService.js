
const Token = require('../models/Token');
const TokenHolding = require('../models/TokenHolding');
const User = require('../models/User');

const getActiveTokens = async () => {
  return await Token.find({ status: 'active' });
};

const getTokenById = async (id) => {
  try {
    const token = await Token.findById(id);
    if (!token) return null;
    return token;
  } catch (error) {
    console.error('Errore in getTokenById:', error);
    throw new Error('Errore nel recupero del token');
  }
};

const getUserHoldings = async (userId) => {
  const holdings = await TokenHolding.find({ user: userId })
    .populate('token')
    .populate('user', 'username email');
  return holdings;
};

const createToken = async (tokenData) => {
  try {
    // Verifica che l'issuer esista
    const issuer = await User.findById(tokenData.issuer);
    if (!issuer) throw new Error('Issuer non trovato');

    // Verifica che simbolo non sia duplicato
    const existing = await Token.findOne({ symbol: tokenData.symbol });
    if (existing) throw new Error('Simbolo già utilizzato');

    const token = new Token({
      ...tokenData,
      status: tokenData.status || 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await token.save();

    // Assegna i token all'issuer (crea holding iniziale)
    const holding = new TokenHolding({
      user: tokenData.issuer,
      token: token._id,
      amount: tokenData.totalSupply,
      lockedAmount: 0,
      purchasePrice: tokenData.tokenPrice || 0,
      walletAddress: tokenData.walletAddress || '0x0000000000000000000000000000000000000000'
    });
    await holding.save();

    return token;
  } catch (error) {
    console.error('Errore in createToken:', error);
    throw error;
  }
};

const purchaseTokens = async (userId, tokenId, amount, moneroTxid) => {
  const token = await Token.findById(tokenId);
  if (!token) throw new Error('Token non trovato');
  if (token.status !== 'active') throw new Error('Token non disponibile');

  const totalPrice = amount * token.tokenPrice;

  let holding = await TokenHolding.findOne({ user: userId, token: tokenId });
  if (!holding) {
    holding = new TokenHolding({
      user: userId,
      token: tokenId,
      amount: 0,
      lockedAmount: 0,
      purchasePrice: token.tokenPrice,
      walletAddress: '0x0000000000000000000000000000000000000000'
    });
  }
  holding.amount += amount;
  await holding.save();

  return holding;
};

/**
 * Wallet Management
 */

const getWalletBalance = async (userId) => {
  try {
    const holdings = await TokenHolding.find({ user: userId })
      .populate('token', 'name symbol tokenPrice status');

    const wallet = {
      userId,
      holdings: [],
      totalValueUSD: 0
    };

    for (const holding of holdings) {
      if (!holding.token) continue;
      const value = holding.amount * (holding.token.tokenPrice || 0);
      wallet.holdings.push({
        token: {
          id: holding.token._id,
          name: holding.token.name,
          symbol: holding.token.symbol,
          price: holding.token.tokenPrice,
          status: holding.token.status
        },
        amount: holding.amount,
        lockedAmount: holding.lockedAmount || 0,
        availableAmount: holding.amount - (holding.lockedAmount || 0),
        walletAddress: holding.walletAddress,
        estimatedValue: value
      });
      wallet.totalValueUSD += value;
    }

    return wallet;
  } catch (error) {
    console.error('Errore in getWalletBalance:', error);
    throw new Error('Errore nel recupero del wallet');
  }
};

const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  if (!amount || amount <= 0) throw new Error('Importo non valido');

  const token = await Token.findById(tokenId);
  if (!token) throw new Error('Token non trovato');
  if (token.status !== 'active') throw new Error('Token non disponibile per trasferimento');

  const toUser = await User.findById(toUserId);
  if (!toUser) throw new Error('Utente destinatario non trovato');

  // Verifica holding mittente
  const fromHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
  if (!fromHolding) throw new Error('Nessun holding trovato per il mittente');

  const available = fromHolding.amount - (fromHolding.lockedAmount || 0);
  if (available < amount) throw new Error('Saldo insufficiente');

  // Deduce dal mittente
  fromHolding.amount -= amount;
  await fromHolding.save();

  // Accredita al destinatario
  let toHolding = await TokenHolding.findOne({ user: toUserId, token: tokenId });
  if (!toHolding) {
    toHolding = new TokenHolding({
      user: toUserId,
      token: tokenId,
      amount: 0,
      lockedAmount: 0,
      purchasePrice: token.tokenPrice || 0,
      walletAddress: '0x0000000000000000000000000000000000000000'
    });
  }
  toHolding.amount += amount;
  await toHolding.save();

  return {
    success: true,
    transfer: {
      from: fromUserId,
      to: toUserId,
      token: { id: token._id, symbol: token.symbol, name: token.name },
      amount,
      timestamp: new Date().toISOString()
    }
  };
};

const lockTokens = async (userId, tokenId, amount) => {
  if (!amount || amount <= 0) throw new Error('Importo non valido');

  const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
  if (!holding) throw new Error('Nessun holding trovato');

  const available = holding.amount - (holding.lockedAmount || 0);
  if (available < amount) throw new Error('Saldo disponibile insufficiente');

  holding.lockedAmount = (holding.lockedAmount || 0) + amount;
  await holding.save();

  return holding;
};

const unlockTokens = async (userId, tokenId, amount) => {
  if (!amount || amount <= 0) throw new Error('Importo non valido');

  const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
  if (!holding) throw new Error('Nessun holding trovato');

  if ((holding.lockedAmount || 0) < amount) throw new Error('Importo bloccato insufficiente');

  holding.lockedAmount = (holding.lockedAmount || 0) - amount;
  await holding.save();

  return holding;
};

const getTokenStats = async (tokenId) => {
  try {
    const token = await Token.findById(tokenId);
    if (!token) throw new Error('Token non trovato');

    const holdings = await TokenHolding.find({ token: tokenId });
    const totalHolders = holdings.length;
    const totalCirculating = holdings.reduce((sum, h) => sum + (h.amount || 0), 0);
    const totalLocked = holdings.reduce((sum, h) => sum + (h.lockedAmount || 0), 0);

    return {
      token: {
        id: token._id,
        name: token.name,
        symbol: token.symbol,
        totalSupply: token.totalSupply,
        tokenPrice: token.tokenPrice,
        status: token.status
      },
      stats: {
        totalHolders,
        totalCirculating,
        totalLocked,
        totalAvailable: totalCirculating - totalLocked,
        marketCap: totalCirculating * (token.tokenPrice || 0)
      }
    };
  } catch (error) {
    console.error('Errore in getTokenStats:', error);
    throw error;
  }
};

module.exports = {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens,
  getWalletBalance,
  transferTokens,
  lockTokens,
  unlockTokens,
  getTokenStats
};
