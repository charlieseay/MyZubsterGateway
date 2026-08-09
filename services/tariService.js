
const axios = require('axios');

const TARI_WALLET_RPC = process.env.TARI_WALLET_RPC || 'http://localhost:12820/json_rpc';

// Compliance: audit log for all RPC calls
const complianceLog = [];

function logComplianceEvent(method, params, result, error) {
  const entry = {
    timestamp: new Date().toISOString(),
    method,
    params: JSON.stringify(params),
    success: !error,
    error: error ? error.message : null,
  };
  complianceLog.push(entry);
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[COMPLIANCE] Tari RPC: ${method} at ${entry.timestamp} - ${entry.success ? 'OK' : 'FAIL'}`);
  }
}

async function tariWalletRequest(method, params = {}) {
  try {
    const response = await axios.post(TARI_WALLET_RPC, {
      jsonrpc: '2.0',
      id: '0',
      method,
      params
    });
    logComplianceEvent(method, params, response.data.result, null);
    return response.data.result;
  } catch (error) {
    logComplianceEvent(method, params, null, error);
    console.error('❌ Errore Tari Wallet RPC:', error.message);
    throw error;
  }
}

async function getBalance() {
  return tariWalletRequest('get_balance');
}

async function mintNFT(name, description, owner, metadata) {
  return tariWalletRequest('mint_nft', {
    name,
    description,
    owner,
    metadata: JSON.stringify(metadata)
  });
}

async function createEscrow(amount, buyer, seller, arbiter) {
  return tariWalletRequest('create_multisig_escrow', {
    amount,
    buyer,
    seller,
    arbiter,
    timeout: 7 * 24 * 60 * 60
  });
}

// Compliance: export audit log accessor
function getComplianceLog() {
  return [...complianceLog];
}

module.exports = {
  getBalance,
  mintNFT,
  createEscrow,
  getComplianceLog
};
