// K-line chart renderer (Canvas)
import { fetchKline } from '../data/yahoo.js';
import { fetchTWKline } from '../data/twse.js';

const PAD = { top: 12, right: 8, bottom: 32, left: 52 };

export async function renderKline(canvas, stock) {
  const ctx = canvas.getContext('2d');
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  canvas.width = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);

  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#475569';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('載入 K 線中…', W / 2, H / 2);

  // Fetch data
  let bars = stock.market === 'TW' ? await fetchTWKline(stock.code) : [];
  if (!bars.length) bars = await fetchKline(stock.code, stock.market, 30);
  if (!bars.length) {
    ctx.fillText('無 K 線資料', W / 2, H / 2);
    return;
  }
  bars = bars.slice(-30);

  _draw(ctx, bars, W, H);
}

function _draw(ctx, bars, W, H) {
  const dW = W - PAD.left - PAD.right;
  const dH = H - PAD.top - PAD.bottom;

  const highs = bars.map(b => b.high);
  const lows = bars.map(b => b.low);
  const maxP = Math.max(...highs);
  const minP = Math.min(...lows);
  const priceRange = maxP - minP || 1;

  const barW = dW / bars.length;
  const candleW = Math.max(2, barW * 0.6);

  const xOf = i => PAD.left + i * barW + barW / 2;
  const yOf = p => PAD.top + dH - ((p - minP) / priceRange) * dH;

  // Background
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, W, H);

  // Grid lines (4)
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = PAD.top + (dH / 4) * i;
    ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(W - PAD.right, y); ctx.stroke();
    const price = maxP - (priceRange / 4) * i;
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(price.toFixed(1), PAD.left - 4, y + 4);
  }

  // Candles
  bars.forEach((b, i) => {
    const isUp = b.close >= b.open;
    const color = isUp ? '#ef4444' : '#22c55e';
    const x = xOf(i);
    const yH = yOf(b.high);
    const yL = yOf(b.low);
    const yO = yOf(b.open);
    const yC = yOf(b.close);

    // Wick
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, yH); ctx.lineTo(x, yL); ctx.stroke();

    // Body
    ctx.fillStyle = color;
    const bodyTop = Math.min(yO, yC);
    const bodyH = Math.max(1, Math.abs(yO - yC));
    ctx.fillRect(x - candleW / 2, bodyTop, candleW, bodyH);
  });

  // Date labels (every ~6 bars)
  ctx.fillStyle = '#475569';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  const step = Math.max(1, Math.floor(bars.length / 5));
  bars.forEach((b, i) => {
    if (i % step === 0) {
      ctx.fillText(b.date.slice(5), xOf(i), H - PAD.bottom + 14);
    }
  });
}
