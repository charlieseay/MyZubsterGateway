
const Token = require('../models/Token');
const TokenHolding = require('../models/TokenHolding');
const User = require('../models/User');

// ---------- COMPLIANCE AUDIT (ANTHEA #1022) ----------
const fs = require('fs');
const COMPLIANCE_LOG = '/tmp/token_compliance.log';

function logTokenEvent(eventType, details) {
  const entry = {
    timestamp: new Date().toISOString(),
    event: eventType,
    details
  };
  try {
    fs.appendFileSync(COMPLIANCE_LOG, JSON.stringify(entry) + '\n');
  } catch (e) {
    console.error('⚠️ Token compliance log error:', e.message);
  }
}

// ---------- SERVICE FUNCTIONS ----------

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

    // Compliance: log token creation
    logTokenEvent('TOKEN_CREATED', {
      tokenId: token._id ? token._id.toString() : null,
      symbol: tokenData.symbol,
      issuer: tokenData.issuer ? tokenData.issuer.toString() : null,
      totalSupply: tokenData.totalSupply
    });

    return token;
  } catch (error) {
    console.error('Errore in createToken:', error);
    logTokenEvent('TOKEN_CREATE_ERROR', { symbol: tokenData.symbol, error: error.message });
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

  // Compliance: log token purchase
  logTokenEvent('TOKEN_PURCHASED', {
    userId: userId ? userId.toString() : null,
    tokenId: tokenId ? tokenId.toString() : null,
    amount,
    totalPrice,
    moneroTxid: moneroTxid || null
  });

  return holding;
};

module.exports = {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens,
  logTokenEvent
};
