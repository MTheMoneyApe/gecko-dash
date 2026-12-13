import type { GameMode, MysteryItem } from '../types/game';

export function podItems(items: readonly MysteryItem[], mode: GameMode, rivals: number) {
  return mode === 'TRAINING' && rivals === 0
    ? items.filter(item => item.category !== 'THROWABLE')
    : items;
}

// The match deadline follows real time even when physics slows for Bullet Time.
export function raceElapsed(start: number, now: number, previous: number) {
  const elapsed = now - start;
  return Number.isFinite(elapsed) ? Math.max(previous, elapsed) : previous;
}

export function resolveAttack(target: { hasShield?: boolean; slowTimer: number; spinTimer: number },
  slow: number, spin: number) {
  if (target.hasShield) {
    target.hasShield = false;
    return 'blocked';
  }
  target.slowTimer = Math.max(target.slowTimer, slow);
  target.spinTimer = Math.max(target.spinTimer, spin);
  return 'hit';
}

export function fitTrack(width: number, height: number, ratio: number) {
  const fitted = Math.min(width, height * ratio);
  return { width: fitted, height: fitted / ratio };
}
