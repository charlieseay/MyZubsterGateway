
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
 * Trasferisce token da un utente a un altro
 */
const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  if (!amount || amount <= 0) throw new Error('Importo non valido');

  const token = await Token.findById(tokenId);
  if (!token) throw new Error('Token non trovato');
  if (token.status !== 'active') throw new Error('Token non disponibile');

  // Verifica che il destinatario esista
  const toUser = await User.findById(toUserId);
  if (!toUser) throw new Error('Utente destinatario non trovato');

  // Recupera holding del mittente
  const fromHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
  if (!fromHolding) throw new Error('Holding non trovata per il mittente');

  const available = fromHolding.amount - (fromHolding.lockedAmount || 0);
  if (available < amount) throw new Error('Saldo insufficiente');

  // Recupera o crea holding del destinatario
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

  fromHolding.amount -= amount;
  toHolding.amount += amount;

  await fromHolding.save();
  await toHolding.save();

  return { fromHolding, toHolding };
};

/**
 * Aggiorna l'indirizzo wallet di un holding
 */
const updateWalletAddress = async (userId, tokenId, walletAddress) => {
  if (!walletAddress || typeof walletAddress !== 'string') {
    throw new Error('Indirizzo wallet non valido');
  }

  let holding = await TokenHolding.findOne({ user: userId, token: tokenId });
  if (!holding) throw new Error('Holding non trovata');

  holding.walletAddress = walletAddress;
  await holding.save();

  return holding;
};

/**
 * Ottieni il saldo wallet di un utente per un token
 */
const getWalletBalance = async (userId, tokenId) => {
  try {
    const holding = await TokenHolding.findOne({ user: userId, token: tokenId })
      .populate('token');
    if (!holding) {
      return { amount: 0, lockedAmount: 0, available: 0, walletAddress: null };
    }
    const available = holding.amount - (holding.lockedAmount || 0);
    return {
      amount: holding.amount,
      lockedAmount: holding.lockedAmount || 0,
      available,
      walletAddress: holding.walletAddress,
      token: holding.token
    };
  } catch (error) {
    console.error('Errore in getWalletBalance:', error);
    throw new Error('Errore nel recupero del saldo wallet');
  }
};

/**
 * Blocca una quantità di token (es. per escrow)
 */
const lockTokens = async (userId, tokenId, amount) => {
  if (!amount || amount <= 0) throw new Error('Importo non valido');

  const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
  if (!holding) throw new Error('Holding non trovata');

  const available = holding.amount - (holding.lockedAmount || 0);
  if (available < amount) throw new Error('Saldo disponibile insufficiente per il blocco');

  holding.lockedAmount = (holding.lockedAmount || 0) + amount;
  await holding.save();

  return holding;
};

/**
 * Sblocca una quantità di token
 */
const unlockTokens = async (userId, tokenId, amount) => {
  if (!amount || amount <= 0) throw new Error('Importo non valido');

  const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
  if (!holding) throw new Error('Holding non trovata');

  if ((holding.lockedAmount || 0) < amount) {
    throw new Error('Importo bloccato insufficiente');
  }

  holding.lockedAmount = (holding.lockedAmount || 0) - amount;
  await holding.save();

  return holding;
};

module.exports = {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens,
  transferTokens,
  updateWalletAddress,
  getWalletBalance,
  lockTokens,
  unlockTokens
};
