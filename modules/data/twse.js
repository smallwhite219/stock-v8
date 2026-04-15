// TWSE + OTC data source

const PROXY = url => 'https://corsproxy.io/?' + encodeURIComponent(url);

/** Fetch top gainers from TWSE (post-market or real-time fallback) */
export async function fetchTWGainers() {
  // Strategy 1: TWSE after-trade top 20
  try {
    const url = 'https://www.twse.com.tw/rwd/zh/afterTrading/MI_INDEX20?response=json';
    const res = await fetch(PROXY(url));
    const data = await res.json();
    if (data?.data?.length) {
      return data.data
        .map(r => ({
          code: r[0],
          name: r[1],
          price: parseFloat((r[8] || '0').replace(/,/g, '')),
          changePercent: parseFloat((r[11] || '0').replace('%', '')),
          volume: parseInt((r[2] || '0').replace(/,/g, ''), 10),
          source: 'gainers',
          market: 'TW',
          weight: 1,
        }))
        .filter(s => s.changePercent > 0)
        .slice(0, 30);
    }
  } catch {}

  // Strategy 2: TWSE real-time MIS
  try {
    const url = 'https://mis.twse.com.tw/stock/api/getCategory.jsp?ex=tse&i=MI_INDEX20';
    const res = await fetch(url);
    const data = await res.json();
    if (data?.msgArray?.length) {
      return data.msgArray
        .map(r => {
          const price = parseFloat(r.z !== '-' ? r.z : r.y);
          const prev = parseFloat(r.y);
          return {
            code: r.c,
            name: r.n,
            price,
            changePercent: prev > 0 ? (price - prev) / prev * 100 : 0,
            volume: parseInt(r.v || 0),
            source: 'gainers',
            market: 'TW',
            weight: 1,
          };
        })
        .filter(s => s.changePercent > 0)
        .slice(0, 30);
    }
  } catch {}

  return [];
}

/** Fetch a single TW stock (TSE then OTC) */
export async function fetchTWStock(code) {
  for (const ex of ['tse', 'otc']) {
    try {
      const url = `https://mis.twse.com.tw/stock/api/getStockInfo.jsp?ex_ch=${ex}_${code}.tw`;
      const res = await fetch(url);
      const data = await res.json();
      const r = data?.msgArray?.[0];
      if (!r || r.z === '-' || r.z === undefined) continue;
      const price = parseFloat(r.z !== '-' ? r.z : r.y);
      const prev = parseFloat(r.y);
      return {
        code,
        name: r.n || code,
        price,
        changePercent: prev > 0 ? (price - prev) / prev * 100 : 0,
        volume: parseInt(r.v || 0),
        market: 'TW',
      };
    } catch {}
  }
  return null;
}

/** Fetch 30-day daily OHLCV from TWSE */
export async function fetchTWKline(code) {
  try {
    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}01`;
    const url = `https://www.twse.com.tw/rwd/zh/afterTrading/STOCK_DAY?stockNo=${code}&date=${ym}&response=json`;
    const res = await fetch(PROXY(url));
    const data = await res.json();
    if (!data?.data?.length) return [];
    return data.data.map(r => ({
      date: r[0].replace(/\//g, '-'),
      open: parseFloat(r[3].replace(/,/g, '')),
      high: parseFloat(r[4].replace(/,/g, '')),
      low: parseFloat(r[5].replace(/,/g, '')),
      close: parseFloat(r[6].replace(/,/g, '')),
      volume: parseInt(r[1].replace(/,/g, ''), 10),
    })).filter(d => !isNaN(d.close));
  } catch {
    return [];
  }
}
