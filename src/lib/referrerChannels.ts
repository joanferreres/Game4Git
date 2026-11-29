export type Channel = 'search' | 'ai' | 'social' | 'direct' | 'other';

// Order matters: gemini.google.com must match before Google.
const RULES: Array<[RegExp, string, Channel]> = [
  [/^(gemini|bard)\.google\.com$/, 'Gemini', 'ai'],
  [/(^|\.)(chatgpt\.com|chat\.openai\.com)$/, 'ChatGPT', 'ai'],
  [/(^|\.)perplexity\.ai$/, 'Perplexity', 'ai'],
  [/(^|\.)claude\.ai$/, 'Claude', 'ai'],
  [/^copilot\.(microsoft\.com|cloud\.microsoft)$/, 'Copilot', 'ai'],
  [/(^|\.)google\.(com?\.)?[a-z]{2,3}$/, 'Google', 'search'],
  [/(^|\.)bing\.com$/, 'Bing', 'search'],
  [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo', 'search'],
  [/^search\.brave\.com$/, 'Brave', 'search'],
  [/(^|\.)yahoo\.com$/, 'Yahoo', 'search'],
  [/(^|\.)ecosia\.org$/, 'Ecosia', 'search'],
  [/(^|\.)yandex\.[a-z.]+$/, 'Yandex', 'search'],
  [/(^|\.)baidu\.com$/, 'Baidu', 'search'],
  [/(^|\.)facebook\.com$/, 'Facebook', 'social'],
  [/(^|\.)instagram\.com$/, 'Instagram', 'social'],
  [/^(t\.co|x\.com|twitter\.com)$/, 'X', 'social'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn', 'social'],
  [/(^|\.)reddit\.com$/, 'Reddit', 'social'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube', 'social'],
];

/** Groups a stored referrer domain into a readable source and its channel. */
export function classifyReferrer(domain: string | null): { source: string; channel: Channel } {
  if (!domain || domain === 'direct' || /(^|\.)game4git\.com$/.test(domain)) {
    return { source: 'direct', channel: 'direct' };
  }
  const rule = RULES.find(([pattern]) => pattern.test(domain));
  return rule ? { source: rule[1], channel: rule[2] } : { source: domain, channel: 'other' };
}
