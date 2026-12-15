import { loadFont as loadPressStart2P } from '@remotion/google-fonts/PressStart2P';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';

const { fontFamily: pressStart2PFamily } = loadPressStart2P();
const { fontFamily: jetBrainsMonoFamily } = loadJetBrainsMono();

export const OBSIDIAN = '#0B0E14';
export const GECKO_GREEN = '#8DC63F';
export const NEON_GREEN = '#00FF85';
export const CRIMSON = '#FF3B5C';
export const GOLD = '#FFD166';
export const CREAM = '#F8FAFC';

export const COLORS = {
  OBSIDIAN,
  GECKO_GREEN,
  NEON_GREEN,
  CRIMSON,
  GOLD,
  CREAM,
} as const;

export const FONT_PIXEL = pressStart2PFamily;
export const FONT_MONO = jetBrainsMonoFamily;

export const PIXEL_BORDER = '4px solid #000000';
export const HARD_SHADOW = '6px 6px 0 #000000';

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION_FRAMES = 2250; // 75 seconds @ 30fps
