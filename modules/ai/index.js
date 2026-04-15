// AI Bridge — unified interface for Groq (OpenAI-compatible) and Claude
import { store } from '../shared/store.js';

/**
 * Call the configured AI provider.
 * @param {Array}  messages   - OpenAI-format messages [{role, content}]
 * @param {Object} opts       - { maxTokens, stream }
 * @returns {Promise<string>} - assistant reply text
 */
export async function callAI(messages, { maxTokens = 500 } = {}) {
  const cfg = store.ai;

  if (cfg.provider === 'groq') {
    return callGroq(messages, cfg, maxTokens);
  } else {
    return callClaude(messages, cfg, maxTokens);
  }
}

async function callGroq(messages, cfg, maxTokens) {
  if (!cfg.groqKey) throw new Error('未設定 Groq API Key');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.groqKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: cfg.groqModel || 'llama-3.3-70b-versatile',
      messages,
      max_tokens: maxTokens,
      temperature: 0.7,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Groq ${res.status}: ${err?.error?.message || res.statusText}`);
  }
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

async function callClaude(messages, cfg, maxTokens) {
  if (!cfg.claudeKey) throw new Error('未設定 Claude API Key');

  // Separate system message from conversation
  const system = messages.find(m => m.role === 'system')?.content;
  const conversation = messages.filter(m => m.role !== 'system');

  const body = {
    model: cfg.claudeModel || 'claude-haiku-4-5-20251001',
    max_tokens: maxTokens,
    messages: conversation,
  };
  if (system) body.system = system;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': cfg.claudeKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Claude ${res.status}: ${err?.error?.message || res.statusText}`);
  }
  const data = await res.json();
  return data.content[0].text.trim();
}

/** Quick connectivity check — returns true if the key works */
export async function testAI() {
  try {
    await callAI([{ role: 'user', content: 'ping' }], { maxTokens: 5 });
    return true;
  } catch {
    return false;
  }
}
