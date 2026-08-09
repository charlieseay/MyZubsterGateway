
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
 * @param {string} fromUserId - ID utente mittente
 * @param {string} toUserId - ID utente destinatario
 * @param {string} tokenId - ID del token
 * @param {number} amount - Quantità da trasferire
 * @returns {object} - { fromHolding, toHolding }
 */
const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  try {
    if (!fromUserId || !toUserId || !tokenId) {
      throw new Error('Parametri mancanti per il trasferimento');
    }
    if (!amount || amount <= 0) {
      throw new Error('Importo non valido per il trasferimento');
    }

    // Verifica che il token esista e sia attivo
    const token = await Token.findById(tokenId);
    if (!token) throw new Error('Token non trovato');
    if (token.status !== 'active') throw new Error('Token non disponibile per il trasferimento');

    // Verifica che il mittente esista
    const fromUser = await User.findById(fromUserId);
    if (!fromUser) throw new Error('Utente mittente non trovato');

    // Verifica che il destinatario esista
    const toUser = await User.findById(toUserId);
    if (!toUser) throw new Error('Utente destinatario non trovato');

    // Recupera holding del mittente
    const fromHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
    if (!fromHolding) throw new Error('Il mittente non possiede questo token');

    // Calcola importo disponibile (escludendo locked)
    const availableAmount = fromHolding.amount - (fromHolding.lockedAmount || 0);
    if (availableAmount < amount) {
      throw new Error(`Saldo insufficiente. Disponibile: ${availableAmount}, Richiesto: ${amount}`);
    }

    // Decrementa dal mittente
    fromHolding.amount -= amount;
    await fromHolding.save();

    // Incrementa al destinatario (crea holding se non esiste)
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

    return { fromHolding, toHolding };
  } catch (error) {
    console.error('Errore in transferTokens:', error);
    throw error;
  }
};

/**
 * Recupera il saldo wallet di un utente per tutti i token
 * @param {string} userId - ID utente
 * @returns {object} - Mappa tokenId -> saldo disponibile
 */
const getWalletBalance = async (userId) => {
  try {
    if (!userId) throw new Error('userId mancante');

    const holdings = await TokenHolding.find({ user: userId }).populate('token');
    const balance = {};

    for (const holding of holdings) {
      if (!holding.token) continue;
      const tokenSymbol = holding.token.symbol || holding.token._id.toString();
      balance[tokenSymbol] = {
        tokenId: holding.token._id,
        tokenName: holding.token.name,
        symbol: holding.token.symbol,
        total: holding.amount,
        locked: holding.lockedAmount || 0,
        available: holding.amount - (holding.lockedAmount || 0),
        walletAddress: holding.walletAddress
      };
    }

    return balance;
  } catch (error) {
    console.error('Errore in getWalletBalance:', error);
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
  getWalletBalance
};
