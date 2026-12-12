import test from 'node:test';
import assert from 'node:assert/strict';
import { buyRush, expireRush, raceCandies, DAY_MS } from '../src/utils/rewards.ts';
import { feedLabel, refreshedQuote } from '../src/utils/feed.ts';
import { TRANSLATIONS } from '../src/i18n/translations.ts';

test('race rewards include zero and the 15 percent threshold', () => {
  assert.deepEqual([-1, 0, 14.99, 15].map(raceCandies), [0, 5, 5, 10]);
});

test('Rush charges once and expires at 24 hours', () => {
  const poor = { candyBalance: 19 };
  assert.equal(buyRush(poor, 100), poor);
  const active = buyRush({ candyBalance: 40 }, 100);
  assert.equal(active.candyBalance, 20);
  assert.equal(buyRush(active, 101), active);
  assert.equal(expireRush(active, DAY_MS + 99), active);
  const expired = expireRush(active, DAY_MS + 100);
  assert.equal(expired.sugarRushActive, false);
  assert.equal(expired.sugarRushEndsAt, null);
  assert.equal(buyRush(expired, DAY_MS + 101).candyBalance, 0);
});

test('outage preserves the last quote until live data returns', () => {
  const live = { source: 'coingecko-public', symbol: 'TAIL', priceChange24h: -4 };
  const demo = { source: 'fallback', symbol: 'SPL', priceChange24h: 12 };
  const cached = refreshedQuote(live, demo);
  assert.deepEqual(cached, { ...live, cached: true });
  assert.equal(feedLabel([refreshedQuote(undefined, demo)]), '🟠 DEMO');
  assert.equal(feedLabel([cached]), '🟡 CACHÉ');
  assert.equal(feedLabel([refreshedQuote(cached, live)]), '🟢 LIVE');
});

test('each locale provides the same keys', () => {
  const keys = obj => Object.entries(obj).flatMap(([k,v]) =>
    typeof v === 'string' ? [k] : keys(v).map(key => k + '.' + key)).sort();
  for (const locale of ['es','zh']) assert.deepEqual(keys(TRANSLATIONS[locale]), keys(TRANSLATIONS.en));
});
