// Data aggregator — merges all sources into a unified stock pool
import { fetchTWGainers, fetchTWStock } from './twse.js';
import { fetchUSStock, fetchTWStockYahoo } from './yahoo.js';
import { fetch8zzSignals } from './eightZZ.js';
import { fetchManualStocks } from './manual.js';
import { store } from '../shared/store.js';

/**
 * Enrich a stock entry that has no price yet (8zz signals arrive without quotes).
 */
async function enrich(s) {
  if (s.price != null) return s;
  let quote =
    s.market === 'TW'
      ? (await fetchTWStock(s.code)) || (await fetchTWStockYahoo(s.code))
      : await fetchUSStock(s.code);
  if (!quote) return null;
  return {
    ...s,
    name: quote.name,
    price: quote.price,
    changePercent: quote.changePercent,
    volume: quote.volume,
  };
}

/**
 * Build the unified stock pool from all three sources.
 * Deduplication: same code+market → merge sources, keep highest weight.
 * Returns the pool array (also stored in store.pool).
 */
export async function buildStockPool() {
  // Fire all three sources concurrently
  const [gainersResult, signalsResult, manualResult] = await Promise.allSettled([
    fetchTWGainers(),
    fetch8zzSignals(),
    fetchManualStocks(),
  ]);

  const gainers = gainersResult.status === 'fulfilled' ? gainersResult.value : [];
  const rawSignals = signalsResult.status === 'fulfilled' ? signalsResult.value : [];
  const manuals = manualResult.status === 'fulfilled' ? manualResult.value : [];

  // Enrich 8zz signals with live price data
  const signalEnriched = (
    await Promise.all(rawSignals.map(enrich))
  ).filter(Boolean);

  // Merge into a map keyed by `${market}-${code}`
  const map = new Map();

  for (const s of [...gainers, ...signalEnriched, ...manuals]) {
    const key = `${s.market}-${s.code}`;
    if (!map.has(key)) {
      map.set(key, { ...s });
    } else {
      const existing = map.get(key);
      // Merge source labels (e.g., 'gainers+8zz')
      const srcSet = new Set([
        ...existing.source.split('+'),
        ...s.source.split('+'),
      ]);
      existing.source = [...srcSet].join('+');
      // Keep highest weight
      existing.weight = Math.max(existing.weight, s.weight);
      // Prefer fresher price (manual / 8zz enriched usually more targeted)
      if (s.price != null) {
        existing.price = s.price;
        existing.changePercent = s.changePercent;
        existing.name = s.name || existing.name;
      }
    }
  }

  store.pool = [...map.values()];
  return store.pool;
}
