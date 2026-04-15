// Individual stock health diagnosis (AI-powered fundamentals)
import { fetchHealthData } from '../ai/analyzer.js';
import { store } from '../shared/store.js';

const VALUATION_LABEL = {
  cheap: { text: '低估', color: '#22c55e' },
  fair:  { text: '合理', color: '#f59e0b' },
  pricey:{ text: '偏貴', color: '#f97316' },
  costly:{ text: '昂貴', color: '#ef4444' },
};

export async function renderHealth(container, stock) {
  const hasAI = store.ai.provider === 'groq' ? !!store.ai.groqKey : !!store.ai.claudeKey;

  if (!hasAI) {
    container.innerHTML = `
      <div class="health-no-ai">
        ⚠️ 請先在設定中填入 API Key，才能使用健診功能。
      </div>`;
    return;
  }

  container.innerHTML = `<div class="health-loading">🔍 AI 正在分析基本面…</div>`;

  const data = await fetchHealthData(stock);
  if (!data) {
    container.innerHTML = `<div class="health-error">❌ 取得健診資料失敗，請稍後再試。</div>`;
    return;
  }

  const val = VALUATION_LABEL[data.valuation] || { text: '未知', color: '#94a3b8' };

  container.innerHTML = `
    <div class="health-grid">
      ${_metric('本益比 PE', data.pe != null ? data.pe.toFixed(1) + 'x' : '—')}
      ${_metric('ROE', data.roe != null ? data.roe.toFixed(1) + '%' : '—')}
      ${_metric('EPS', data.eps != null ? data.eps.toFixed(2) : '—')}
      ${_metric('營收成長', data.revenue_growth != null ? (data.revenue_growth >= 0 ? '+' : '') + data.revenue_growth.toFixed(1) + '%' : '—')}
      ${_metric('負債比', data.debt_ratio != null ? data.debt_ratio.toFixed(1) + '%' : '—')}
      <div class="health-metric">
        <div class="health-label">估值</div>
        <div class="health-value" style="color:${val.color}">${val.text}</div>
      </div>
    </div>
    <div class="health-summary">💬 ${data.summary || '—'}</div>
    <div class="health-disclaimer">⚠ 資料由 AI 估算，僅供參考，不構成投資建議。</div>
  `;
}

function _metric(label, value) {
  return `
    <div class="health-metric">
      <div class="health-label">${label}</div>
      <div class="health-value">${value}</div>
    </div>`;
}
