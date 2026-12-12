import type { LiveTokenData } from '../types/game';

export function feedLabel(tokens: LiveTokenData[]) {
  if (!tokens.length) return '…';
  if (tokens.some(token => token.source === 'fallback')) return '🟠 DEMO';
  return tokens.some(token => token.cached) ? '🟡 CACHÉ' : '🟢 LIVE';
}

export function refreshedQuote(previous: LiveTokenData | undefined, next: LiveTokenData) {
  if (next.source === 'fallback' && previous && previous.source !== 'fallback') {
    return { ...previous, cached: true };
  }
  return next;
}
