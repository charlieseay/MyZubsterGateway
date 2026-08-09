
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
 * Ottieni il saldo del wallet per un utente e token specifico
 */
const getWalletBalance = async (userId, tokenId) => {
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
    console.error('Errore in getWalletBalance:', error);
    throw new Error('Errore nel recupero del saldo wallet');
  }
};

/**
 * Trasferisci token da un utente ad un altro
 */
const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Importo non valido');

    const token = await Token.findById(tokenId);
    if (!token) throw new Error('Token non trovato');
    if (token.status !== 'active') throw new Error('Token non disponibile per il trasferimento');

    // Verifica che il destinatario esista
    const toUser = await User.findById(toUserId);
    if (!toUser) throw new Error('Utente destinatario non trovato');

    // Recupera holding del mittente
    const fromHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
    if (!fromHolding) throw new Error('Nessun holding trovato per il mittente');

    const availableAmount = fromHolding.amount - (fromHolding.lockedAmount || 0);
    if (availableAmount < amount) throw new Error('Saldo insufficiente');

    // Decrementa dal mittente
    fromHolding.amount -= amount;
    await fromHolding.save();

    // Incrementa nel destinatario (crea holding se non esiste)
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
      amount,
      tokenId,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Errore in transferTokens:', error);
    throw error;
  }
};

/**
 * Crea o aggiorna il wallet address per un utente e token
 */
const setWalletAddress = async (userId, tokenId, walletAddress) => {
  try {
    if (!walletAddress) throw new Error('Indirizzo wallet non valido');

    let holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) {
      const token = await Token.findById(tokenId);
      if (!token) throw new Error('Token non trovato');
      holding = new TokenHolding({
        user: userId,
        token: tokenId,
        amount: 0,
        lockedAmount: 0,
        purchasePrice: token.tokenPrice || 0,
        walletAddress
      });
    } else {
      holding.walletAddress = walletAddress;
    }
    await holding.save();
    return holding;
  } catch (error) {
    console.error('Errore in setWalletAddress:', error);
    throw error;
  }
};

/**
 * Blocca una quantità di token (per escrow o altre operazioni)
 */
const lockTokens = async (userId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Importo non valido');

    const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) throw new Error('Nessun holding trovato');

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
 * Sblocca una quantità di token precedentemente bloccati
 */
const unlockTokens = async (userId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Importo non valido');

    const holding = await TokenHolding.findOne({ user: userId, token: tokenId });
    if (!holding) throw new Error('Nessun holding trovato');

    if ((holding.lockedAmount || 0) < amount) throw new Error('Importo bloccato insufficiente');

    holding.lockedAmount = (holding.lockedAmount || 0) - amount;
    await holding.save();
    return holding;
  } catch (error) {
    console.error('Errore in unlockTokens:', error);
    throw error;
  }
};

/**
 * Ottieni tutti i wallet di un utente con relativi saldi
 */
const getUserWallets = async (userId) => {
  try {
    const holdings = await TokenHolding.find({ user: userId })
      .populate('token', 'name symbol tokenPrice status totalSupply');

    return holdings.map(h => ({
      tokenId: h.token ? h.token._id : null,
      tokenName: h.token ? h.token.name : null,
      tokenSymbol: h.token ? h.token.symbol : null,
      walletAddress: h.walletAddress,
      amount: h.amount,
      lockedAmount: h.lockedAmount || 0,
      availableAmount: h.amount - (h.lockedAmount || 0),
      purchasePrice: h.purchasePrice
    }));
  } catch (error) {
    console.error('Errore in getUserWallets:', error);
    throw new Error('Errore nel recupero dei wallet utente');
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
  setWalletAddress,
  lockTokens,
  unlockTokens,
  getUserWallets
};
