// Lottery card flip UI
import { fmt, pctColor, sourceLabel, sourceColor } from '../shared/utils.js';

export function initLotteryUI(container, { onDraw, onAnalyze, onCoach }) {
  container.innerHTML = `
    <div class="lottery-wrap">
      <div class="card-scene">
        <div class="card" id="lotteryCard">
          <div class="card-face card-front">
            <div class="card-front-icon">🎴</div>
            <div class="card-front-hint">點擊抽籤</div>
          </div>
          <div class="card-face card-back">
            <div class="card-back-tags" id="cardTags"></div>
            <div class="card-back-name" id="cardName">—</div>
            <div class="card-back-code" id="cardCode">—</div>
            <div class="card-back-price" id="cardPrice">—</div>
            <div class="card-back-pct" id="cardPct">—</div>
            <div class="card-back-8zz" id="card8zz" style="display:none"></div>
          </div>
        </div>
      </div>

      <div class="lottery-actions">
        <button class="btn-draw" id="btnDraw">🎴 抽籤</button>
        <div class="btn-result-group" id="resultGroup" style="display:none">
          <button class="btn-action" id="btnAnalyze">📊 個股分析</button>
          <button class="btn-action btn-ai" id="btnCoach">🤖 AI 教練</button>
          <button class="btn-action btn-redraw" id="btnRedraw">🔄 再抽</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btnDraw').addEventListener('click', onDraw);
  document.getElementById('btnRedraw').addEventListener('click', () => {
    resetCard();
    onDraw();
  });
  document.getElementById('btnAnalyze').addEventListener('click', onAnalyze);
  document.getElementById('btnCoach').addEventListener('click', onCoach);
}

/** Flip the card to reveal a stock */
export function revealCard(stock) {
  // Build source tags
  const sources = stock.source.split('+');
  document.getElementById('cardTags').innerHTML = sources
    .map(s => `<span class="source-tag" style="background:${sourceColor(s)}">${sourceLabel(s)}</span>`)
    .join('');

  document.getElementById('cardName').textContent = stock.name || stock.code;
  document.getElementById('cardCode').textContent =
    `${stock.code}  ·  ${stock.market === 'US' ? '美股' : '台股'}`;
  document.getElementById('cardPrice').textContent =
    stock.price != null
      ? fmt.price(stock.price, stock.market === 'US' ? 'USD' : 'TWD')
      : '—';

  const pct = stock.changePercent ?? 0;
  const pctEl = document.getElementById('cardPct');
  pctEl.textContent = fmt.pct(pct);
  pctEl.style.color = pctColor(pct);

  // 8zz extra info
  const zzEl = document.getElementById('card8zz');
  if (stock.source.includes('8zz') && stock.direction) {
    zzEl.style.display = 'block';
    const icon = stock.direction === 'bullish' ? '📈' : '📉';
    zzEl.textContent = `${icon} 8zz反指 ${stock.dirLabel || stock.direction}（${stock.flipDate?.slice(0, 10) || ''}）`;
  } else {
    zzEl.style.display = 'none';
  }

  // Flip animation
  document.getElementById('lotteryCard').classList.add('is-flipped');

  setTimeout(() => {
    document.getElementById('btnDraw').style.display = 'none';
    document.getElementById('resultGroup').style.display = 'flex';
  }, 650);
}

/** Reset card to front face */
export function resetCard() {
  document.getElementById('lotteryCard').classList.remove('is-flipped');
  document.getElementById('btnDraw').style.display = 'block';
  document.getElementById('resultGroup').style.display = 'none';
}
