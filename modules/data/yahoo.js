// Yahoo Finance data source (US stocks + TW fallback + Kline)

const PROXY = url => 'https://corsproxy.io/?' + encodeURIComponent(url);

async function yahooChart(symbol, range = '1d') {
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=${range}`;
  const res = await fetch(PROXY(url), { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Yahoo ${res.status}`);
  const data = await res.json();
  const result = data?.chart?.result?.[0];
  if (!result) throw new Error('No result');
  return result;
}

/** Fetch a US stock quote */
export async function fetchUSStock(symbol) {
  try {
    const result = await yahooChart(symbol);
    const meta = result.meta;
    const price = meta.regularMarketPrice;
    const prev = meta.previousClose ?? meta.chartPreviousClose;
    return {
      code: symbol,
      name: meta.longName || meta.shortName || symbol,
      price,
      changePercent: prev > 0 ? (price - prev) / prev * 100 : 0,
      volume: meta.regularMarketVolume ?? 0,
      currency: meta.currency || 'USD',
      market: 'US',
    };
  } catch {
    return null;
  }
}

/** Fetch a TW stock via Yahoo Finance (as TWSE fallback) */
export async function fetchTWStockYahoo(code) {
  try {
    const result = await yahooChart(code + '.TW');
    const meta = result.meta;
    const price = meta.regularMarketPrice;
    const prev = meta.previousClose ?? meta.chartPreviousClose;
    return {
      code,
      name: meta.longName || meta.shortName || code,
      price,
      changePercent: prev > 0 ? (price - prev) / prev * 100 : 0,
      volume: meta.regularMarketVolume ?? 0,
      market: 'TW',
    };
  } catch {
    return null;
  }
}

/** Fetch OHLCV kline data (works for both TW and US) */
export async function fetchKline(code, market, days = 30) {
  const symbol = market === 'TW' ? code + '.TW' : code;
  const range = days <= 30 ? '1mo' : days <= 90 ? '3mo' : '6mo';
  try {
    const result = await yahooChart(symbol, range);
    const { timestamp, indicators } = result;
    if (!timestamp?.length) return [];
    const q = indicators.quote[0];
    return timestamp
      .map((t, i) => ({
        date: new Date(t * 1000).toISOString().split('T')[0],
        open: q.open[i],
        high: q.high[i],
        low: q.low[i],
        close: q.close[i],
        volume: q.volume[i],
      }))
      .filter(d => d.close != null && !isNaN(d.close));
  } catch {
    return [];
  }
}
