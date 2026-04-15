// AI one-shot analysis panel
import { analyzeStock } from '../ai/analyzer.js';
import { store } from '../shared/store.js';

export async function renderAnalysis(container, stock) {
  const hasAI = store.ai.provider === 'groq' ? !!store.ai.groqKey : !!store.ai.claudeKey;

  if (!hasAI) {
    container.innerHTML = `<div class="analysis-no-ai">⚠️ 請先設定 API Key。</div>`;
    return;
  }

  container.innerHTML = `<div class="analysis-loading">🤖 AI 分析中…</div>`;

  try {
    const text = await analyzeStock(stock);
    container.innerHTML = `<div class="analysis-text">${_md(text)}</div>`;
  } catch (err) {
    container.innerHTML = `<div class="analysis-error">❌ ${err.message}</div>`;
  }
}

// Minimal markdown: bold + line breaks
function _md(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}
