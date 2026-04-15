/**
 * Weighted random draw from the stock pool.
 * Stocks with higher weight appear more often.
 */
export function weightedDraw(pool) {
  if (!pool.length) return null;
  const total = pool.reduce((sum, s) => sum + (s.weight ?? 1), 0);
  let rand = Math.random() * total;
  for (const stock of pool) {
    rand -= stock.weight ?? 1;
    if (rand <= 0) return stock;
  }
  return pool[pool.length - 1];
}
