// Global state — single source of truth
export const store = {
  // Stock pool: { code, name, price, changePercent, volume, source, weight, market }
  pool: [],

  // AI settings
  ai: {
    provider: 'groq',                      // 'groq' | 'claude'
    groqKey: '',
    groqModel: 'llama-3.3-70b-versatile',
    claudeKey: '',
    claudeModel: 'claude-haiku-4-5-20251001',
  },

  // Manual codes: [{ code, market }]
  manualCodes: [],

  // Last drawn stock
  lastDraw: null,

  // Draw history (max 50)
  history: [],
};

const LS_KEY = 'stock-v8-state';

export function saveStore() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      ai: store.ai,
      manualCodes: store.manualCodes,
      history: store.history.slice(0, 50),
    }));
  } catch {}
}

export function loadStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    if (saved.ai) Object.assign(store.ai, saved.ai);
    if (saved.manualCodes) store.manualCodes = saved.manualCodes;
    if (saved.history) store.history = saved.history;
  } catch {}
}
