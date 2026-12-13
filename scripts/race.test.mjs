import test from 'node:test';
import assert from 'node:assert/strict';
import { raceElapsed, fitTrack, resolveAttack } from '../src/utils/race.ts';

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
