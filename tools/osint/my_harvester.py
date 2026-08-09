
#!/usr/bin/env python3
"""
My DeepWebHarvester - Scraping OSINT di siti onion

COMPLIANCE NOTICE (ANTHEA Sistema Compliance - Issue #1022):
This tool is intended ONLY for authorized security research and OSINT
investigations on systems you own or have explicit written permission to scan.
Unauthorized use against third-party systems may violate applicable laws.
All usage is logged for compliance audit purposes.
"""

import re
import json
import time
import datetime
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

TARGET = "http://awazonsnag7pv4jxhfeiw37nuibg3gibokou2sawcgucapt3d2tyggid.onion"
PROXY = {'http': 'socks5h://127.0.0.1:9050', 'https': 'socks5h://127.0.0.1:9050'}

# Compliance: audit log path
AUDIT_LOG = '/tmp/harvester_audit.log'

def log_compliance_event(event_type, details):
    """Log compliance events for audit trail (ANTHEA #1022)."""
    entry = {
        'timestamp': datetime.datetime.utcnow().isoformat() + 'Z',
        'event': event_type,
        'details': details
    }
    try:
        with open(AUDIT_LOG, 'a') as f:
            f.write(json.dumps(entry) + '\n')
    except Exception as e:
        print(f"⚠️ Audit log error: {e}")

def harvest(url, depth=1):
    visited = set()
    results = {'pages': [], 'btc': [], 'xmr': [], 'links': []}

    # Compliance: log scan initiation
    log_compliance_event('SCAN_START', {'target': url, 'depth': depth})

    def crawl(page_url, current_depth):
        if current_depth > depth or page_url in visited:
            return
        visited.add(page_url)
        print(f"🔍 {page_url}")
        try:
            r = requests.get(page_url, proxies=PROXY, timeout=30)
            if r.status_code != 200:
                return
            soup = BeautifulSoup(r.text, 'html.parser')
            
            # Estrai indirizzi
            btc = re.findall(r'\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b', r.text)
            xmr = re.findall(r'\b4[0-9AB][1-9A-HJ-NP-Za-km-z]{93}\b', r.text)
            results['btc'].extend(btc)
            results['xmr'].extend(xmr)
            results['pages'].append(page_url)
            
            # Trova link
            for link in soup.find_all('a', href=True):
                href = link['href']
                full = urljoin(page_url, href)
                if '.onion' in full and full not in visited:
                    results['links'].append(full)
                    if current_depth < depth:
                        crawl(full, current_depth + 1)
            time.sleep(1)
        except Exception as e:
            print(f"❌ Errore: {e}")
            log_compliance_event('SCAN_ERROR', {'url': page_url, 'error': str(e)})
    
    crawl(url, 0)
    results['btc'] = list(set(results['btc']))
    results['xmr'] = list(set(results['xmr']))

    # Compliance: log scan completion
    log_compliance_event('SCAN_COMPLETE', {
        'target': url,
        'pages_visited': len(results['pages']),
        'btc_found': len(results['btc']),
        'xmr_found': len(results['xmr']),
        'links_found': len(results['links'])
    })

    return results

if __name__ == "__main__":
    print("🧅 My DeepWebHarvester")
    print("⚖️  COMPLIANCE: Authorized use only. All activity is logged.")
    data = harvest(TARGET, depth=1)
    print(f"📊 Pagine: {len(data['pages'])}")
    print(f"💰 BTC: {len(data['btc'])}")
    print(f"💰 XMR: {len(data['xmr'])}")
    print(f"🔗 Link: {len(data['links'])}")
    with open('/tmp/my_harvest.json', 'w') as f:
        json.dump(data, f, indent=2)
    print(f"📋 Audit log: {AUDIT_LOG}")
