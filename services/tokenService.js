
const Token = require('../models/Token');
const TokenHolding = require('../models/TokenHolding');
const User = require('../models/User');

// Simple in-memory cache for dashboard performance optimization
const cache = new Map();
const CACHE_TTL = 60 * 1000; // 60 seconds

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
}

function invalidateCache(key) {
  cache.delete(key);
}

const getActiveTokens = async () => {
  const cacheKey = 'active_tokens';
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const tokens = await Token.find({ status: 'active' })
    .lean()
    .select('name symbol tokenPrice totalSupply status createdAt');
  setCache(cacheKey, tokens);
  return tokens;
};

const getTokenById = async (id) => {
  const cacheKey = `token_${id}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const token = await Token.findById(id).lean();
    if (!token) return null;
    setCache(cacheKey, token);
    return token;
  } catch (error) {
    console.error('Errore in getTokenById:', error);
    throw new Error('Errore nel recupero del token');
  }
};

const getUserHoldings = async (userId) => {
  const cacheKey = `holdings_${userId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const holdings = await TokenHolding.find({ user: userId })
    .populate('token', 'name symbol tokenPrice status')
    .populate('user', 'username email')
    .lean();
  setCache(cacheKey, holdings);
  return holdings;
};

const createToken = async (tokenData) => {
  try {
    // Verifica che l'issuer esista
    const issuer = await User.findById(tokenData.issuer).lean().select('_id');
    if (!issuer) throw new Error('Issuer non trovato');

    // Verifica che simbolo non sia duplicato
    const existing = await Token.findOne({ symbol: tokenData.symbol }).lean().select('_id');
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

    // Invalidate relevant caches
    invalidateCache('active_tokens');
    invalidateCache(`holdings_${tokenData.issuer}`);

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

  // Invalidate relevant caches after purchase
  invalidateCache(`holdings_${userId}`);
  invalidateCache(`token_${tokenId}`);
  invalidateCache('active_tokens');

  return holding;
};

module.exports = {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  createToken,
  purchaseTokens,
  invalidateCache
};
