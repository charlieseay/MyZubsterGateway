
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
    const user = await User.findById(userId);
    if (!user) throw new Error('Utente non trovato');

    const holdings = await TokenHolding.find({ user: userId })
      .populate('token');

    const wallet = {
      userId,
      totalTokenTypes: holdings.length,
      holdings: holdings.map(h => ({
        tokenId: h.token ? h.token._id : null,
        tokenName: h.token ? h.token.name : 'Unknown',
        tokenSymbol: h.token ? h.token.symbol : 'N/A',
        amount: h.amount || 0,
        lockedAmount: h.lockedAmount || 0,
        availableAmount: (h.amount || 0) - (h.lockedAmount || 0),
        walletAddress: h.walletAddress,
        purchasePrice: h.purchasePrice || 0
      })),
      totalValue: holdings.reduce((sum, h) => {
        const price = h.purchasePrice || 0;
        const amount = h.amount || 0;
        return sum + (price * amount);
      }, 0)
    };

    return wallet;
  } catch (error) {
    console.error('Errore in getWalletBalance:', error);
    throw error;
  }
};

const transferTokens = async (fromUserId, toUserId, tokenId, amount) => {
  try {
    if (!amount || amount <= 0) throw new Error('Importo non valido');

    const [fromUser, toUser, token] = await Promise.all([
      User.findById(fromUserId),
      User.findById(toUserId),
      Token.findById(tokenId)
    ]);

    if (!fromUser) throw new Error('Mittente non trovato');
    if (!toUser) throw new Error('Destinatario non trovato');
    if (!token) throw new Error('Token non trovato');
    if (token.status !== 'active') throw new Error('Token non disponibile per trasferimento');

    const fromHolding = await TokenHolding.findOne({ user: fromUserId, token: tokenId });
    if (!fromHolding) throw new Error('Holding non trovata per il mittente');

    const available = (fromHolding.amount || 0) - (fromHolding.lockedAmount || 0);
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
      fromUserId,
      toUserId,
      tokenId,
      amount,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Errore in transferTokens:', error);
    throw error;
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

module.exports = {
  getActiveTokens,
  getTokenById,
  getUserHoldings,
  getWalletBalance,
  transferTokens,
  createToken,
  purchaseTokens
};
