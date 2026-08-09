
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
  try {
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
  } catch (error) {
    console.error('Errore in purchaseTokens:', error);
    throw error;
  }
};

/**
 * Trasferisce token da un utente a un altro
 */
const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Quantità non valida');

    const token = await Token.findById(tokenId);
    if (!token) throw new Error('Token non trovato');
    if (token.status !== 'active') throw new Error('Token non disponibile per trasferimento');

    // Verifica che il destinatario esista
    const toUser = await User.findById(toUserId);
    if (!toUser) throw new Error('Destinatario non trovato');

    // Controlla holding del mittente
    const fromHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
    if (!fromHolding) throw new Error('Nessun holding trovato per il mittente');

    const availableAmount = fromHolding.amount - (fromHolding.lockedAmount || 0);
    if (availableAmount < amount) throw new Error('Saldo insufficiente per il trasferimento');

    // Sottrai dal mittente
    fromHolding.amount -= amount;
    await fromHolding.save();

    // Aggiungi al destinatario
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

    return { fromHolding, toHolding, amount, tokenId };
  } catch (error) {
    console.error('Errore in transferTokens:', error);
    throw error;
  }
};

/**
 * Ottieni il saldo di un utente per un token specifico
 */
const getTokenBalance = async (userId, tokenId) => {
  try {
    const holding = await TokenHolding.findOne({ user: userId, token: tokenId })
      .populate('token');
    if (!holding) {
      return { amount: 0, lockedAmount: 0, availableAmount: 0 };
    }
    const availableAmount = holding.amount - (holding.lockedAmount || 0);
    return {
      amount: holding.amount,
      lockedAmount: holding.lockedAmount || 0,
      availableAmount,
      walletAddress: holding.walletAddress,
      token: holding.token
    };
  } catch (error) {
    console.error('Errore in getTokenBalance:', error);
    throw error;
  }
};

/**
 * Aggiorna l'indirizzo wallet di un holding
 */
const updateWalletAddress = async (userId, tokenId, walletAddress) => {
  try {
    if (!walletAddress) throw new Error('Indirizzo wallet non valido');

    let holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) throw new Error('Holding non trovato');

    holding.walletAddress = walletAddress;
    await holding.save();
    return holding;
  } catch (error) {
    console.error('Errore in updateWalletAddress:', error);
    throw error;
  }
};

/**
 * Blocca una quantità di token (per escrow o ordini)
 */
const lockTokens = async (userId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Quantità non valida');

    const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) throw new Error('Holding non trovato');

    const availableAmount = holding.amount - (holding.lockedAmount || 0);
    if (availableAmount < amount) throw new Error('Saldo disponibile insufficiente');

    holding.lockedAmount = (holding.lockedAmount || 0) + amount;
    await holding.save();
    return holding;
  } catch (error) {
    console.error('Errore in lockTokens:', error);
    throw error;
  }
};

/**
 * Sblocca una quantità di token
 */
const unlockTokens = async (userId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Quantità non valida');

    const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) throw new Error('Holding non trovato');

    if ((holding.lockedAmount || 0) < amount) throw new Error('Quantità bloccata insufficiente');

    holding.lockedAmount = (holding.lockedAmount || 0) - amount;
    await holding.save();
    return holding;
  } catch (error) {
    console.error('Errore in unlockTokens:', error);
    throw error;
  }
};

/**
 * Ottieni statistiche di un token
 */
const getTokenStats = async (tokenId) => {
  try {
    const token = await Token.findById(tokenId);
    if (!token) throw new Error('Token non trovato');

    const holdings = await TokenHolding.find({ token: tokenId });
    const totalHolders = holdings.length;
    const totalCirculating = holdings.reduce((sum, h) => sum + (h.amount || 0), 0);
    const totalLocked = holdings.reduce((sum, h) => sum + (h.lockedAmount || 0), 0);

    return {
      token,
      totalHolders,
      totalCirculating,
      totalLocked,
      totalSupply: token.totalSupply || 0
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
  transferTokens,
  getTokenBalance,
  updateWalletAddress,
  lockTokens,
  unlockTokens,
  getTokenStats
};
