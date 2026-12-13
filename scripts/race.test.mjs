import test from 'node:test';
import assert from 'node:assert/strict';
import { MYSTERY_ITEMS } from '../src/data/gameData.ts';
import { raceElapsed, fitTrack, resolveAttack, podItems } from '../src/utils/race.ts';

test('a slow frame or pause never extends a race', () => {
  assert.equal(raceElapsed(100, 60100, 50), 60000);
  assert.equal(raceElapsed(200, 190, 30), 30);
  assert.equal(raceElapsed(200, NaN, 30), 30);
});

test('shield absorbs one attack, without a slow or spin', () => {
  for (const [slow, spin] of [[2.2, 1.1], [2.5, 1.2], [2.2, 1]]) {
    const target = { hasShield: true, slowTimer: 0, spinTimer: 0 };
    assert.equal(resolveAttack(target, slow, spin), 'blocked');
    assert.deepEqual(target, { hasShield: false, slowTimer: 0, spinTimer: 0 });
    assert.equal(resolveAttack(target, slow, spin), 'hit');
    assert.deepEqual(target, { hasShield: false, slowTimer: slow, spinTimer: spin });
  }
});

test('fit track keeps its aspect ratio in portrait and landscape', () => {
  for (const [w,h,ratio] of [[1120,350,860/350],[1120,404,860/350],[370,620,520/350]]) {
    const size = fitTrack(w, h, ratio);
    assert.ok(size.width <= w && size.height <= h + 1e-6);
    assert.ok(Math.abs(size.width / size.height - ratio) < 1e-6);
  }
});

test('solo Training draws only usable boosts and collectibles', () => {
  const solo = podItems(MYSTERY_ITEMS, 'TRAINING', 0);
  assert.deepEqual(solo.map(item => item.id), MYSTERY_ITEMS
    .filter(item => !['gas_fee_shockwave', 'rug_pull_banana', 'red_candle_missile'].includes(item.id))
    .map(item => item.id));
  assert.equal(podItems(MYSTERY_ITEMS, 'TRAINING', 1), MYSTERY_ITEMS);
  assert.equal(podItems(MYSTERY_ITEMS, 'RACE', 2), MYSTERY_ITEMS);
});
