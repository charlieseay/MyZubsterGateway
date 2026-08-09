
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

const getWalletBalance = async (userId) => {
  try {
    const holdings = await TokenHolding.find({ user: userId })
      .populate('token');
    
    const wallet = {
      userId,
      holdings: [],
      totalValueXMR: 0
    };

    for (const holding of holdings) {
      if (!holding.token) continue;
      const availableAmount = holding.amount - (holding.lockedAmount || 0);
      const valueXMR = availableAmount * (holding.token.tokenPrice || 0);
      wallet.holdings.push({
        tokenId: holding.token._id,
        symbol: holding.token.symbol,
        name: holding.token.name,
        amount: holding.amount,
        lockedAmount: holding.lockedAmount || 0,
        availableAmount,
        tokenPrice: holding.token.tokenPrice || 0,
        valueXMR,
        walletAddress: holding.walletAddress
      });
      wallet.totalValueXMR += valueXMR;
    }

    return wallet;
  } catch (error) {
    console.error('Errore in getWalletBalance:', error);
    throw new Error('Errore nel recupero del wallet');
  }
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

  if (!amount || amount <= 0) throw new Error('Quantità non valida');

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

const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Quantità non valida');

    const token = await Token.findById(tokenId);
    if (!token) throw new Error('Token non trovato');
    if (token.status !== 'active') throw new Error('Token non disponibile per trasferimento');

    const toUser = await User.findById(toUserId);
    if (!toUser) throw new Error('Destinatario non trovato');

    const fromHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
    if (!fromHolding) throw new Error('Nessun holding trovato per il mittente');

    const available = fromHolding.amount - (fromHolding.lockedAmount || 0);
    if (available < amount) throw new Error('Saldo insufficiente');

    fromHolding.amount -= amount;
    await fromHolding.save();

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
      fromHolding,
      toHolding,
      transferred: amount,
      tokenSymbol: token.symbol
    };
  } catch (error) {
    console.error('Errore in transferTokens:', error);
    throw error;
  }
};

const lockTokens = async (userId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Quantità non valida');

    const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) throw new Error('Nessun holding trovato');

    const available = holding.amount - (holding.lockedAmount || 0);
    if (available < amount) throw new Error('Saldo disponibile insufficiente per il lock');

    holding.lockedAmount = (holding.lockedAmount || 0) + amount;
    await holding.save();

    return holding;
  } catch (error) {
    console.error('Errore in lockTokens:', error);
    throw error;
  }
};

const unlockTokens = async (userId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Quantità non valida');

    const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) throw new Error('Nessun holding trovato');

    if ((holding.lockedAmount || 0) < amount) throw new Error('Quantità bloccata insufficiente');

    holding.lockedAmount = (holding.lockedAmount || 0) - amount;
    await holding.save();

    return holding;
  } catch (error) {
    console.error('Errore in unlockTokens:', error);
    throw error;
  }
};

module.exports = {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  getWalletBalance,
  createToken,
  purchaseTokens,
  transferTokens,
  lockTokens,
  unlockTokens
};
