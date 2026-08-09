
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const fs = require('fs');
const path = require('path');

// ---------- CONFIGURAZIONE ----------
const TOR_PROXY = 'socks5h://127.0.0.1:9050';
const TIMEOUT = 120;

// ---------- COMPLIANCE (ANTHEA #1022) ----------
const COMPLIANCE_LOG = '/tmp/scanner_compliance.log';

function logComplianceEvent(eventType, details) {
  const entry = {
    timestamp: new Date().toISOString(),
    event: eventType,
    details
  };
  try {
    fs.appendFileSync(COMPLIANCE_LOG, JSON.stringify(entry) + '\n');
  } catch (e) {
    console.error('⚠️ Compliance log error:', e.message);
  }
}

function assertAuthorized(target) {
  // Compliance gate: log every scan request for audit trail
  logComplianceEvent('SCAN_REQUESTED', { target });
  // Additional authorization checks can be added here
}

// ---------- SCANNER FUNZIONI ----------

/**
 * OnionScan – Analisi sicurezza del servizio onion
 */
async function scanOnion(target) {
  assertAuthorized(target);
  try {
    const cmd = `onionscan -verbose ${target}`;
    const { stdout, stderr } = await execPromise(cmd, { timeout: TIMEOUT * 1000 });
    logComplianceEvent('ONIONSCAN_COMPLETE', { target, success: true });
    return { success: true, output: stdout, errors: stderr };
  } catch (error) {
    logComplianceEvent('ONIONSCAN_ERROR', { target, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * Nmap via Tor – Scansione porte
 */
async function nmapOnion(target) {
  assertAuthorized(target);
  try {
    const cmd = `proxychains4 nmap -sT -Pn -p 80,443,22,8080,3000 ${target}`;
    const { stdout, stderr } = await execPromise(cmd, { timeout: TIMEOUT * 1000 });
    logComplianceEvent('NMAP_COMPLETE', { target, success: true });
    return { success: true, output: stdout, errors: stderr };
  } catch (error) {
    logComplianceEvent('NMAP_ERROR', { target, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * SSL/TLS Scanner
 */
async function sslScan(target) {
  assertAuthorized(target);
  try {
    // Per onion, usiamo openssl s_client
    const cmd = `echo | openssl s_client -connect ${target}:443 -servername ${target} 2>/dev/null | openssl x509 -noout -dates -issuer -subject`;
    const { stdout, stderr } = await execPromise(cmd, { timeout: 30000 });
    logComplianceEvent('SSL_SCAN_COMPLETE', { target, success: true });
    return { success: true, output: stdout, errors: stderr };
  } catch (error) {
    logComplianceEvent('SSL_SCAN_ERROR', { target, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * Headers Analyzer
 */
async function headersScan(target) {
  assertAuthorized(target);
  try {
    const cmd = `curl --socks5-hostname 127.0.0.1:9050 -I -m 30 http://${target}`;
    const { stdout, stderr } = await execPromise(cmd, { timeout: 30000 });
    logComplianceEvent('HEADERS_SCAN_COMPLETE', { target, success: true });
    return { success: true, output: stdout, errors: stderr };
  } catch (error) {
    logComplianceEvent('HEADERS_SCAN_ERROR', { target, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * OSINT Crawler – Estrazione wallet e metadati
 */
async function osintCrawl(target) {
  assertAuthorized(target);
  try {
    const scriptPath = '/root/onion_osint_scanner.py';
    const cmd = `python3 ${scriptPath} --target http://${target} --output /tmp/osint_result.json`;
    const { stdout, stderr } = await execPromise(cmd, { timeout: TIMEOUT * 1000 });
    // Leggi il risultato JSON
    let results = {};
    try {
      results = JSON.parse(fs.readFileSync('/tmp/osint_result.json', 'utf8'));
    } catch (e) {
      results = { error: 'No JSON output' };
    }
    logComplianceEvent('OSINT_CRAWL_COMPLETE', { target, success: true });
    return { success: true, results, output: stdout };
  } catch (error) {
    logComplianceEvent('OSINT_CRAWL_ERROR', { target, error: error.message });
    return { success: false, error: error.message };
  }
}

/**
 * Scansione completa (tutti gli scanner)
 */
async function fullScan(target) {
  logComplianceEvent('FULL_SCAN_START', { target });

  const results = {
    target,
    timestamp: new Date().toISOString(),
    scans: {}
  };

  const scanners = [
    { name: 'onionscan', fn: scanOnion },
    { name: 'nmap', fn: nmapOnion },
    { name: 'ssl', fn: sslScan },
    { name: 'headers', fn: headersScan },
    { name: 'osint', fn: osintCrawl }
  ];

  for (const scanner of scanners) {
    console.log(`🔍 Esecuzione: ${scanner.name} su ${target}`);
    try {
      results.scans[scanner.name] = await scanner.fn(target);
    } catch (e) {
      results.scans[scanner.name] = { success: false, error: e.message };
    }
  }

  logComplianceEvent('FULL_SCAN_COMPLETE', { target, scanners: Object.keys(results.scans) });

  return results;
}

module.exports = {
  scanOnion,
  nmapOnion,
  sslScan,
  headersScan,
  osintCrawl,
  fullScan,
  logComplianceEvent
};
