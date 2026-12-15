import type { AudioKey, ClipKey } from './manifest';

/**
 * Toggle media assets as you drop real recordings into `trailer/public/clips/`
 * and `trailer/public/audio/`.
 *
 * All flags default to `false` so Remotion Studio previews immediately with
 * animated 16-bit pixel placeholders (using real Gecko sprites & track art)
 * without failing on missing `.mp4` or `.mp3` files.
 *
 * To enable a recorded clip or audio track:
 * 1. Place the file at the matching path in `trailer/public/` (see `manifest.ts`).
 * 2. Flip its flag below from `false` to `true`.
 */
export const AVAILABLE_CLIPS: Record<ClipKey, boolean> = {
  lands: true,
  tokenFuel: true,
  greenRace: true,
  redCombat: true,
  solanaSign: true,
  walletPopup: true,
  pvp: true,
  backpackMobile: true,
};

export const AVAILABLE_AUDIO: Record<AudioKey, boolean> = {
  bgm: false,
  voiceover: false,
};
