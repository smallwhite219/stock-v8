// AI Analyzer — one-shot analysis and health check
import { callAI } from './index.js';
import { ANALYZER_PROMPT, HEALTH_PROMPT, FISHERMAN_COMMENT } from './prompts.js';

/** One-shot stock analysis, returns text */
export async function analyzeStock(stock) {
  const messages = [
    { role: 'user', content: ANALYZER_PROMPT(stock) },
  ];
  return callAI(messages, { maxTokens: 500 });
}

/** Fetch fundamental health data as JSON */
export async function fetchHealthData(stock) {
  try {
    const raw = await callAI(
      [{ role: 'user', content: HEALTH_PROMPT(stock) }],
      { maxTokens: 300 }
    );
    // Strip possible markdown fences
    const json = raw.replace(/```json?/gi, '').replace(/```/g, '').trim();
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** Generate fisherman-style comment for the draw result */
export async function fishermanComment(stock) {
  try {
    return await callAI(
      [{ role: 'user', content: FISHERMAN_COMMENT(stock) }],
      { maxTokens: 100 }
    );
  } catch {
    return null;
  }
}
