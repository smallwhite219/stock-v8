export function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

export const fmt = {
  pct: n => (n >= 0 ? '+' : '') + Number(n).toFixed(2) + '%',
  price: (n, currency = 'TWD') =>
    currency === 'USD'
      ? '$' + Number(n).toFixed(2)
      : 'NT$' + Number(n).toFixed(2),
  vol: n => {
    if (!n) return '—';
    if (n >= 1e8) return (n / 1e8).toFixed(1) + '億';
    if (n >= 1e4) return (n / 1e4).toFixed(0) + '萬';
    return String(n);
  },
};

export function pctColor(n) {
  return n > 0 ? '#ef4444' : n < 0 ? '#22c55e' : '#94a3b8';
}

export function sourceLabel(source) {
  const map = { manual: '自選', gainers: '漲幅榜', '8zz': '8zz反指' };
  return source.split('+').map(s => map[s] || s).join(' · ');
}

export function sourceColor(source) {
  const map = { manual: '#6366f1', gainers: '#f59e0b', '8zz': '#10b981' };
  const first = source.split('+')[0];
  return map[first] || '#4b5563';
}

// US ADR → TW stock code
const ADR_TO_TW = {
  TSM: '2330', UMC: '2303', ASX: '2311', SPIL: '2325',
  AUO: '2409', HIMAX: '3081', CAMT: '3105', KYEC: '2366',
  IMOS: '6533', AEHR: null, SIFY: null,
};

/**
 * Normalize 8zz ticker → { code, market } or null (skip futures/invalid)
 */
export function normalizeTicker(ticker) {
  if (!ticker) return null;
  // Skip futures/indices (contains = or ^)
  if (/[=^]/.test(ticker)) return null;
  // Taiwan .TW / .TWO suffix
  if (ticker.endsWith('.TW') || ticker.endsWith('.TWO')) {
    return { code: ticker.replace(/\.(TWO?|TW)$/, ''), market: 'TW' };
  }
  // Pure TW numeric code
  if (/^\d{4,6}[A-Z]?$/.test(ticker)) return { code: ticker, market: 'TW' };
  // Known ADR → TW
  if (ticker in ADR_TO_TW) {
    return ADR_TO_TW[ticker] ? { code: ADR_TO_TW[ticker], market: 'TW' } : null;
  }
  // US equity (1-5 uppercase letters)
  if (/^[A-Z]{1,5}$/.test(ticker)) return { code: ticker, market: 'US' };
  return null;
}

export function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}
