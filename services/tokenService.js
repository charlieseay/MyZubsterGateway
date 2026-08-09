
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
 * Recupera il saldo del wallet per un utente (tutti i token)
 * @param {string} userId - ID dell'utente
 * @returns {Promise<Array>} - Array di holdings con saldo per ogni token
 */
const getWalletBalance = async (userId) => {
  try {
    if (!userId) throw new Error('userId richiesto');

    const holdings = await TokenHolding.find({ user: userId })
      .populate('token', 'name symbol tokenPrice status totalSupply');

    const wallet = holdings.map((h) => ({
      tokenId: h.token ? h.token._id : null,
      tokenName: h.token ? h.token.name : 'Unknown',
      tokenSymbol: h.token ? h.token.symbol : 'N/A',
      amount: h.amount || 0,
      lockedAmount: h.lockedAmount || 0,
      availableAmount: (h.amount || 0) - (h.lockedAmount || 0),
      purchasePrice: h.purchasePrice || 0,
      currentValue: h.token ? (h.amount || 0) * (h.token.tokenPrice || 0) : 0,
      walletAddress: h.walletAddress || '0x0000000000000000000000000000000000000000'
    }));

    return wallet;
  } catch (error) {
    console.error('Errore in getWalletBalance:', error);
    throw error;
  }
};

/**
 * Trasferisce token da un utente a un altro
 * @param {string} fromUserId - ID mittente
 * @param {string} toUserId - ID destinatario
 * @param {string} tokenId - ID del token
 * @param {number} amount - Quantità da trasferire
 * @returns {Promise<Object>} - Risultato del trasferimento
 */
const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  try {
    if (!fromUserId || !toUserId || !tokenId || !amount) {
      throw new Error('Parametri mancanti per il trasferimento');
    }
    if (amount <= 0) throw new Error('Importo deve essere positivo');
    if (fromUserId === toUserId) throw new Error('Non puoi trasferire token a te stesso');

    // Verifica token
    const token = await Token.findById(tokenId);
    if (!token) throw new Error('Token non trovato');
    if (token.status !== 'active') throw new Error('Token non disponibile per trasferimento');

    // Verifica mittente
    const [fromUser, toUser] = await Promise.all([
      User.findById(fromUserId),
      User.findById(toUserId)
    ]);
    if (!fromUser) throw new Error('Utente mittente non trovato');
    if (!toUser) throw new Error('Utente destinatario non trovato');

    // Recupera holding mittente
    const senderHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
    if (!senderHolding) throw new Error('Il mittente non possiede questo token');

    const available = (senderHolding.amount || 0) - (senderHolding.lockedAmount || 0);
    if (available < amount) {
      throw new Error(`Saldo insufficiente. Disponibile: ${available}, Richiesto: ${amount}`);
    }

    // Aggiorna holding mittente
    senderHolding.amount -= amount;
    await senderHolding.save();

    // Aggiorna o crea holding destinatario
    let receiverHolding = await TokenHolding.findOne({ user: toUserId, token: tokenId });
    if (!receiverHolding) {
      receiverHolding = new TokenHolding({
        user: toUserId,
        token: tokenId,
        amount: 0,
        lockedAmount: 0,
        purchasePrice: token.tokenPrice || 0,
        walletAddress: '0x0000000000000000000000000000000000000000'
      });
    }
    receiverHolding.amount += amount;
    await receiverHolding.save();

    return {
      success: true,
      from: fromUserId,
      to: toUserId,
      tokenId,
      tokenSymbol: token.symbol,
      amount,
      timestamp: new Date().toISOString(),
      senderNewBalance: senderHolding.amount,
      receiverNewBalance: receiverHolding.amount
    };
  } catch (error) {
    console.error('Errore in transferTokens:', error);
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
  transferTokens
};
