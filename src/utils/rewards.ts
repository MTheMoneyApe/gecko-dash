import type { CandyState } from '../types/game';

export const DAY_MS = 86_400_000;
export const SUGAR_RUSH_COST = 20;
export const FEDORA_COST = 50;

export function raceCandies(change: number) {
  return change >= 15 ? 10 : change >= 0 ? 5 : 0;
}

export function buyRush(state: CandyState, now: number): CandyState {
  if (state.candyBalance < SUGAR_RUSH_COST || (state.sugarRushEndsAt ?? 0) > now) return state;
  return { ...state, candyBalance: state.candyBalance - SUGAR_RUSH_COST,
    sugarRushActive: true, sugarRushEndsAt: now + DAY_MS };
}

export function expireRush(state: CandyState, now: number): CandyState {
  return state.sugarRushActive && (state.sugarRushEndsAt ?? 0) <= now
    ? { ...state, sugarRushActive: false, sugarRushEndsAt: null } : state;
}
