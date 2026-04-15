// Manual stock input — validation + persistence
import { fetchTWStock } from './twse.js';
import { fetchUSStock, fetchTWStockYahoo } from './yahoo.js';
import { store, saveStore } from '../shared/store.js';

/**
 * Validate a code (TW numeric → TWSE; letters → Yahoo US).
 * Returns stock info object, or null if invalid.
 */
export async function validateStock(raw) {
  const code = raw.trim().toUpperCase();
  if (!code) return null;

  // Taiwan numeric codes
  if (/^\d{4,6}[A-Z]?$/.test(code)) {
    const tw = await fetchTWStock(code) || await fetchTWStockYahoo(code);
    return tw;
  }

  // US equity (1–5 letters)
  if (/^[A-Z]{1,5}$/.test(code)) {
    return await fetchUSStock(code);
  }

  // Unknown format — try both
  return (await fetchTWStock(code)) || (await fetchUSStock(code));
}

/** Add a validated stock to the manual list (no-op if already present) */
export function addManual(stock) {
  const exists = store.manualCodes.some(
    m => m.code === stock.code && m.market === stock.market
  );
  if (!exists) {
    store.manualCodes.push({ code: stock.code, market: stock.market });
    saveStore();
  }
}

/** Remove a code from the manual list */
export function removeManual(code, market) {
  store.manualCodes = store.manualCodes.filter(
    m => !(m.code === code && m.market === market)
  );
  saveStore();
}

/** Fetch latest prices for all manually added codes */
export async function fetchManualStocks() {
  const results = await Promise.all(
    store.manualCodes.map(async ({ code, market }) => {
      let stock =
        market === 'TW'
          ? (await fetchTWStock(code)) || (await fetchTWStockYahoo(code))
          : await fetchUSStock(code);
      if (!stock) return null;
      return { ...stock, source: 'manual', weight: 2 };
    })
  );
  return results.filter(Boolean);
}
