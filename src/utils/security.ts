export const MAX_CHAT_LENGTH = 180;
export const CHAT_RATE_LIMIT_MS = 1500;
export const MAX_LANES_INDEX = 4; // 0..4 (TOTAL_LANES = 5)
export const MAX_PLAUSIBLE_DISTANCE_M = 12_000;
export const MAX_PLAUSIBLE_SCORE = 250_000;

export interface SanitizedPvpState {
  wallet: string;
  peerId?: string;
  geckoId: string;
  lane: number;
  distanceM: number;
  score: number;
  isNitro: boolean;
  isSpinning: boolean;
}

/**
 * Sanitizes and validates an incoming PvP STATE packet.
 * Rejects out-of-range lanes (outside 0..4), implausible speeds/distances,
 * or identity spoofing when expectedSenderWallet / expectedPeerId is provided.
 */
export function sanitizePvpStatePacket(
  state: unknown,
  expectedSenderWallet?: string,
  expectedPeerId?: string
): SanitizedPvpState | null {
  if (!state || typeof state !== 'object') return null;
  const s = state as Record<string, unknown>;

  const wallet = typeof s.wallet === 'string' ? s.wallet.trim() : '';
  const peerId = typeof s.peerId === 'string' ? s.peerId.trim() : undefined;

  if (!wallet) return null;
  if (expectedSenderWallet && wallet !== expectedSenderWallet) {
    return null;
  }
  if (expectedPeerId && peerId && peerId !== expectedPeerId) {
    return null;
  }

  const lane = Number(s.lane);
  if (!Number.isInteger(lane) || lane < 0 || lane > MAX_LANES_INDEX) {
    return null;
  }

  const distanceM = Number(s.distanceM);
  if (!Number.isFinite(distanceM) || distanceM < 0 || distanceM > MAX_PLAUSIBLE_DISTANCE_M) {
    return null;
  }

  const score = Number(s.score);
  if (!Number.isFinite(score) || score < 0 || score > MAX_PLAUSIBLE_SCORE) {
    return null;
  }

  const geckoId = typeof s.geckoId === 'string' ? s.geckoId : 'rookie_house';

  return {
    wallet,
    peerId,
    geckoId,
    lane,
    distanceM,
    score,
    isNitro: Boolean(s.isNitro),
    isSpinning: Boolean(s.isSpinning),
  };
}

/**
 * Sanitizes plain-text chat messages (strips HTML angle brackets / control chars,
 * enforces 180-char max and 1.5s rate-limit).
 */
export function sanitizeChatInput(
  rawText: string,
  lastSentAtMs: number,
  nowMs: number = Date.now()
): { ok: true; text: string } | { ok: false; reason: 'empty' | 'rate_limit' } {
  if (nowMs - lastSentAtMs < CHAT_RATE_LIMIT_MS) {
    return { ok: false, reason: 'rate_limit' };
  }

  const stripped = String(rawText ?? '')
    .replace(/<[^>]*>?/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, MAX_CHAT_LENGTH);

  if (!stripped) {
    return { ok: false, reason: 'empty' };
  }

  return { ok: true, text: stripped };
}

/**
 * Validates a leaderboard submission for cryptographic signature presence and physical plausibility.
 */
export function validateLeaderboardSubmission(entry: {
  player: string;
  score: number;
  distanceM?: number;
  timeMs: number;
  verified?: boolean;
  signature?: string;
}): { ok: boolean; reason?: string } {
  if (!entry.verified || !entry.signature || entry.signature.trim().length < 16) {
    return { ok: false, reason: 'Missing cryptographic signMessage signature.' };
  }
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(entry.player.trim())) {
    return { ok: false, reason: 'Invalid Solana wallet address.' };
  }
  if (!Number.isFinite(entry.timeMs) || entry.timeMs < 5_000 || entry.timeMs > 180_000) {
    return { ok: false, reason: 'Implausible race duration.' };
  }
  const dist = entry.distanceM ?? 0;
  if (!Number.isFinite(dist) || dist < 0 || dist > MAX_PLAUSIBLE_DISTANCE_M) {
    return { ok: false, reason: 'Implausible distance.' };
  }
  if (!Number.isFinite(entry.score) || entry.score < 0 || entry.score > MAX_PLAUSIBLE_SCORE) {
    return { ok: false, reason: 'Implausible score.' };
  }
  return { ok: true };
}
