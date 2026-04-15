// 8zz Contrarian Indicator data source
import { normalizeTicker } from '../shared/utils.js';

const EVENTS_URL =
  'https://hansai-art.github.io/8zz-Contrarian-Indicator-TradingView/events.json';
const LOOKBACK_DAYS = 30;

/**
 * Fetch and return 8zz flip signals from the last LOOKBACK_DAYS days.
 * Returns: [{ code, market, direction, strength, flipDate, source, weight }]
 */
export async function fetch8zzSignals() {
  try {
    const res = await fetch(EVENTS_URL);
    if (!res.ok) throw new Error(`8zz fetch failed: ${res.status}`);
    const data = await res.json();

    const cutoff = Date.now() - LOOKBACK_DAYS * 86_400_000;

    const signals = (data.events || [])
      .filter(e => {
        if (!e.is_flip) return false;
        const ts = new Date(e.date).getTime();
        return !isNaN(ts) && ts >= cutoff;
      })
      .map(e => {
        const norm = normalizeTicker(e.ticker);
        if (!norm) return null;
        return {
          ...norm,
          direction: e.direction,        // 'bullish' | 'bearish'
          dirLabel: e.dir_label || '',
          strength: e.strength || 1,
          flipDate: e.date,
          source: '8zz',
          weight: 3,
          // price to be filled in by data/index.js enrichment
          price: null,
          changePercent: null,
          name: null,
        };
      })
      .filter(Boolean);

    // Deduplicate by code+market — keep most recent flip
    const seen = new Map();
    for (const s of signals) {
      const key = `${s.market}-${s.code}`;
      if (!seen.has(key) || new Date(s.flipDate) > new Date(seen.get(key).flipDate)) {
        seen.set(key, s);
      }
    }

    return [...seen.values()];
  } catch (err) {
    console.warn('[8zz] fetch failed:', err.message);
    return [];
  }
}
