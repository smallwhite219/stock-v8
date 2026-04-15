// AI Coach — multi-turn chat UI
import { callAI } from './index.js';
import { COACH_SYSTEM } from './prompts.js';
import { fmt } from '../shared/utils.js';

let history = [];
let currentStock = null;

/** Open or re-focus the coach modal for a given stock */
export function openCoach(stock) {
  currentStock = stock;

  const modal = document.getElementById('coachModal');
  const tag = document.getElementById('coachStockTag');
  const msgs = document.getElementById('coachMessages');

  tag.textContent = `${stock.name}（${stock.code}）`;
  modal.style.display = 'flex';

  if (history.length === 0 || history[0]._stock !== stock.code) {
    history = [{ _stock: stock.code }]; // sentinel
    msgs.innerHTML = '';
    _appendMsg('ai',
      `你好！我是你的 AI 投資教練 🎣\n我們來聊聊 **${stock.name}（${stock.code}）**。\n\n` +
      `目前報價：${stock.market === 'US' ? '$' : 'NT$'}${stock.price?.toFixed(2) ?? '—'}，` +
      `今日 ${fmt.pct(stock.changePercent ?? 0)}。\n\n有什麼想問的？`
    );
  }
}

export function closeCoach() {
  document.getElementById('coachModal').style.display = 'none';
}

export function initCoachUI() {
  document.getElementById('coachSend').addEventListener('click', sendMessage);
  document.getElementById('coachInput').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  document.getElementById('coachClose').addEventListener('click', closeCoach);
}

async function sendMessage() {
  const input = document.getElementById('coachInput');
  const text = input.value.trim();
  if (!text || !currentStock) return;
  input.value = '';

  _appendMsg('user', text);

  const stockCtx = `股名：${currentStock.name}（${currentStock.code}，${currentStock.market === 'US' ? '美股' : '台股'}）\n` +
    `現價：${currentStock.price?.toFixed(2) ?? '—'}，今日 ${fmt.pct(currentStock.changePercent ?? 0)}`;

  const apiHistory = history
    .filter(m => m.role)
    .map(m => ({ role: m.role, content: m.content }));

  apiHistory.push({ role: 'user', content: text });

  const typingId = _appendTyping();
  document.getElementById('coachSend').disabled = true;

  try {
    const reply = await callAI(
      [{ role: 'system', content: COACH_SYSTEM(stockCtx) }, ...apiHistory],
      { maxTokens: 400 }
    );
    _removeTyping(typingId);
    history.push({ role: 'user', content: text });
    history.push({ role: 'assistant', content: reply });
    _appendMsg('ai', reply);
  } catch (err) {
    _removeTyping(typingId);
    _appendMsg('error', `⚠️ ${err.message}`);
  } finally {
    document.getElementById('coachSend').disabled = false;
  }
}

function _appendMsg(type, text) {
  const msgs = document.getElementById('coachMessages');
  const div = document.createElement('div');
  div.className = `coach-msg coach-msg-${type}`;
  // Simple markdown bold
  div.innerHTML = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

function _appendTyping() {
  const id = 'typing-' + Date.now();
  const msgs = document.getElementById('coachMessages');
  const div = document.createElement('div');
  div.id = id;
  div.className = 'coach-msg coach-msg-ai coach-typing';
  div.textContent = '…';
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return id;
}

function _removeTyping(id) {
  document.getElementById(id)?.remove();
}
