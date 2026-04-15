// Stock detail panel orchestrator
import { renderKline } from './kline.js';
import { renderHealth } from './health.js';
import { renderAnalysis } from './metrics.js';
import { fmt, pctColor } from '../shared/utils.js';

let _currentStock = null;
let _activeTab = 'analysis';

export function initStockPanel() {
  document.querySelectorAll('.stock-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('stockPanelClose').addEventListener('click', closeStockPanel);
}

export function openStockPanel(stock) {
  _currentStock = stock;
  _activeTab = 'analysis';

  // Header
  document.getElementById('stockPanelName').textContent = stock.name || stock.code;
  document.getElementById('stockPanelCode').textContent =
    `${stock.code} · ${stock.market === 'US' ? '美股' : '台股'}`;
  const pct = stock.changePercent ?? 0;
  const priceEl = document.getElementById('stockPanelPrice');
  priceEl.innerHTML =
    `<span>${fmt.price(stock.price, stock.market === 'US' ? 'USD' : 'TWD')}</span>` +
    `<span style="color:${pctColor(pct)};margin-left:8px;">${fmt.pct(pct)}</span>`;

  document.getElementById('stockPanel').style.display = 'flex';
  switchTab('analysis');
}

export function closeStockPanel() {
  document.getElementById('stockPanel').style.display = 'none';
}

function switchTab(tab) {
  _activeTab = tab;
  document.querySelectorAll('.stock-tab').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === tab)
  );

  const body = document.getElementById('stockPanelBody');

  if (tab === 'kline') {
    body.innerHTML = '<canvas id="klineCanvas" style="width:100%;height:260px;display:block;"></canvas>';
    renderKline(document.getElementById('klineCanvas'), _currentStock);
  } else if (tab === 'health') {
    body.innerHTML = '<div id="healthContainer"></div>';
    renderHealth(document.getElementById('healthContainer'), _currentStock);
  } else {
    body.innerHTML = '<div id="analysisContainer"></div>';
    renderAnalysis(document.getElementById('analysisContainer'), _currentStock);
  }
}
