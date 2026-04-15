// Main app orchestrator
import { store, loadStore, saveStore } from './modules/shared/store.js';
import { debounce, fmt, pctColor, sourceLabel, sourceColor } from './modules/shared/utils.js';
import { buildStockPool } from './modules/data/index.js';
import { validateStock, addManual, removeManual } from './modules/data/manual.js';
import { weightedDraw } from './modules/lottery/index.js';
import { initLotteryUI, revealCard, resetCard } from './modules/lottery/ui.js';
import { initStockPanel, openStockPanel } from './modules/stock/index.js';
import { initCoachUI, openCoach } from './modules/ai/coach.js';
import { fishermanComment } from './modules/ai/analyzer.js';

// ── Bootstrap ──────────────────────────────────────────────
loadStore();
initStockPanel();
initCoachUI();

initLotteryUI(document.getElementById('lotteryContainer'), {
  onDraw: handleDraw,
  onAnalyze: () => store.lastDraw && openStockPanel(store.lastDraw),
  onCoach: () => store.lastDraw && openCoach(store.lastDraw),
});

// Load pool on start
loadPool();

// ── Pool Loading ────────────────────────────────────────────
async function loadPool() {
  setStatus('⏳ 載入股票池…');
  try {
    await buildStockPool();
    renderPool();
    setStatus(`✅ 股票池已就緒 · ${store.pool.length} 支`);
  } catch (e) {
    setStatus('❌ 載入失敗，請重試');
  }
}

function renderPool() {
  const container = document.getElementById('poolList');
  if (!store.pool.length) {
    container.innerHTML = '<div class="pool-empty">股票池為空，請新增股票或重新整理</div>';
    return;
  }

  // Group by primary source
  const groups = { manual: [], gainers: [], '8zz': [] };
  store.pool.forEach(s => {
    const primary = s.source.split('+')[0];
    (groups[primary] || groups['gainers']).push(s);
  });

  const groupLabel = { manual: '⭐ 自選', gainers: '📈 漲幅榜', '8zz': '🎯 8zz 反指' };
  let html = '';
  for (const [key, stocks] of Object.entries(groups)) {
    if (!stocks.length) continue;
    html += `<div class="pool-group-label">${groupLabel[key]}</div>`;
    html += stocks.map(s => `
      <div class="pool-item" data-code="${s.code}" data-market="${s.market}">
        <div class="pool-item-left">
          <span class="pool-source-dot" style="background:${sourceColor(s.source)}"></span>
          <div>
            <div class="pool-name">${s.name || s.code}</div>
            <div class="pool-code">${s.code} · ${s.market}</div>
          </div>
        </div>
        <div class="pool-item-right">
          <div class="pool-pct" style="color:${pctColor(s.changePercent ?? 0)}">${fmt.pct(s.changePercent ?? 0)}</div>
          ${s.source.includes('manual')
            ? `<button class="pool-remove" data-code="${s.code}" data-market="${s.market}">✕</button>`
            : ''}
        </div>
      </div>`).join('');
  }
  container.innerHTML = html;

  // Remove buttons
  container.querySelectorAll('.pool-remove').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      removeManual(btn.dataset.code, btn.dataset.market);
      loadPool();
    });
  });
}

// ── Lottery Draw ────────────────────────────────────────────
async function handleDraw() {
  if (!store.pool.length) {
    setStatus('❌ 股票池為空，請先新增股票');
    return;
  }
  const stock = weightedDraw(store.pool);
  if (!stock) return;

  store.lastDraw = stock;
  store.history.unshift({ ...stock, drawnAt: new Date().toISOString() });
  saveStore();

  revealCard(stock);

  // Async fisherman comment
  const hasAI = store.ai.provider === 'groq' ? !!store.ai.groqKey : !!store.ai.claudeKey;
  if (hasAI) {
    const comment = await fishermanComment(stock).catch(() => null);
    if (comment) {
      const el = document.getElementById('fishermanComment');
      if (el) { el.textContent = comment; el.style.display = 'block'; }
    }
  }
}

// ── Manual Input ────────────────────────────────────────────
const validateDebounced = debounce(async (code) => {
  if (!code) { clearValidation(); return; }
  setValidation('loading', '🔍 查詢中…');
  const stock = await validateStock(code);
  if (stock) {
    setValidation('ok', `✅ ${stock.name} (${stock.market})`);
    document.getElementById('addStockBtn').disabled = false;
    document.getElementById('addStockBtn')._stock = stock;
  } else {
    setValidation('err', '❌ 找不到此代號');
    document.getElementById('addStockBtn').disabled = true;
  }
}, 500);

document.getElementById('manualInput').addEventListener('input', e => {
  document.getElementById('addStockBtn').disabled = true;
  validateDebounced(e.target.value.trim().toUpperCase());
});

document.getElementById('addStockBtn').addEventListener('click', () => {
  const stock = document.getElementById('addStockBtn')._stock;
  if (!stock) return;
  addManual(stock);
  document.getElementById('manualInput').value = '';
  clearValidation();
  loadPool();
});

document.getElementById('refreshPoolBtn').addEventListener('click', loadPool);

function setValidation(type, msg) {
  const el = document.getElementById('validationMsg');
  el.textContent = msg;
  el.className = 'validation-msg validation-' + type;
}
function clearValidation() {
  document.getElementById('validationMsg').textContent = '';
}

// ── Settings Modal ──────────────────────────────────────────
document.getElementById('settingsBtn').addEventListener('click', openSettings);
document.getElementById('settingsClose').addEventListener('click', closeSettings);
document.getElementById('settingsSave').addEventListener('click', saveSettings);

document.getElementById('providerSelect').addEventListener('change', e => {
  const isGroq = e.target.value === 'groq';
  document.getElementById('groqSettings').style.display = isGroq ? 'block' : 'none';
  document.getElementById('claudeSettings').style.display = isGroq ? 'none' : 'block';
});

function openSettings() {
  const cfg = store.ai;
  document.getElementById('providerSelect').value = cfg.provider;
  document.getElementById('groqKeyInput').value = cfg.groqKey;
  document.getElementById('groqModelSelect').value = cfg.groqModel;
  document.getElementById('claudeKeyInput').value = cfg.claudeKey;
  document.getElementById('claudeModelSelect').value = cfg.claudeModel;

  const isGroq = cfg.provider === 'groq';
  document.getElementById('groqSettings').style.display = isGroq ? 'block' : 'none';
  document.getElementById('claudeSettings').style.display = isGroq ? 'none' : 'block';

  document.getElementById('settingsModal').style.display = 'flex';
}

function closeSettings() {
  document.getElementById('settingsModal').style.display = 'none';
}

function saveSettings() {
  store.ai.provider = document.getElementById('providerSelect').value;
  store.ai.groqKey = document.getElementById('groqKeyInput').value.trim();
  store.ai.groqModel = document.getElementById('groqModelSelect').value;
  store.ai.claudeKey = document.getElementById('claudeKeyInput').value.trim();
  store.ai.claudeModel = document.getElementById('claudeModelSelect').value;
  saveStore();
  closeSettings();
  setStatus('✅ AI 設定已儲存');
}

// ── Status bar ──────────────────────────────────────────────
function setStatus(msg) {
  document.getElementById('statusBar').textContent = msg;
}
