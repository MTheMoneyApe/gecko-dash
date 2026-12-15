export const CLIPS = {
  lands: 'clips/01-lands.mp4',
  tokenFuel: 'clips/02-token-fuel.mp4',
  greenRace: 'clips/03-green-race.mp4',
  redCombat: 'clips/04-red-combat.mp4',
  solanaSign: 'clips/05-solana-sign.mp4',
  walletPopup: 'clips/05b-wallet-popup.mp4',
  pvp: 'clips/06-pvp.mp4',
  backpackMobile: 'clips/07-backpack-mobile.mp4',
} as const;

export type ClipKey = keyof typeof CLIPS;

export const AUDIO = {
  bgm: 'audio/bgm.mp3',
  voiceover: 'audio/voiceover.mp3',
} as const;

export type AudioKey = keyof typeof AUDIO;

export const SFX = {
  blipStart: 'audio/sfx/blip-start.wav',
  wipeWhoosh: 'audio/sfx/wipe-whoosh.wav',
  verifyChime: 'audio/sfx/verify-chime.wav',
  alertRed: 'audio/sfx/alert-red.wav',
} as const;

export type SfxKey = keyof typeof SFX;

export const PFP_SPRITE = 'sprites/pfp.png';

export interface SpriteAsset {
  id: string;
  name: string;
  src: string;
  accent: string;
}

export const GECKO_SPRITES: readonly SpriteAsset[] = [
  {
    id: 'rookie-house',
    name: 'Rookie House Gecko',
    src: 'sprites/geckos/rookie-house.png',
    accent: '#8DC63F',
  },
  {
    id: 'flow-caribeno',
    name: 'El Flow Caribeño',
    src: 'sprites/geckos/flow-caribeno.png',
    accent: '#00FF85',
  },
  {
    id: 'selva-striker',
    name: 'Selva Striker',
    src: 'sprites/geckos/selva-striker.png',
    accent: '#8DC63F',
  },
  {
    id: 'condor-andino',
    name: 'Cóndor Andino',
    src: 'sprites/geckos/condor-andino.png',
    accent: '#FFD166',
  },
  {
    id: 'bangkok-tokay',
    name: 'Bangkok Tokay',
    src: 'sprites/geckos/bangkok-tokay.png',
    accent: '#FF3B5C',
  },
  {
    id: 'tarentola-rooftop',
    name: 'Tarentola Rooftop',
    src: 'sprites/geckos/tarentola-rooftop.png',
    accent: '#F8FAFC',
  },
] as const;

export const TRACK_THUMBNAILS: readonly SpriteAsset[] = [
  {
    id: 'candy-street',
    name: 'Candy Street',
    src: 'sprites/tracks/candy-street.png',
    accent: '#FFD166',
  },
  {
    id: 'malecon-caribe',
    name: 'Malecón Caribe',
    src: 'sprites/tracks/malecon-caribe.png',
    accent: '#00FF85',
  },
  {
    id: 'selva-bioluminiscente',
    name: 'Selva Bioluminiscente',
    src: 'sprites/tracks/selva-bioluminiscente.png',
    accent: '#8DC63F',
  },
  {
    id: 'ruinas-andinas',
    name: 'Ruinas Andinas',
    src: 'sprites/tracks/ruinas-andinas.png',
    accent: '#FFD166',
  },
  {
    id: 'bangkok-night',
    name: 'Bangkok Night',
    src: 'sprites/tracks/bangkok-night.png',
    accent: '#FF3B5C',
  },
  {
    id: 'azoteas-nocturnas',
    name: 'Azoteas Nocturnas',
    src: 'sprites/tracks/azoteas-nocturnas.png',
    accent: '#F8FAFC',
  },
] as const;

export interface ItemTokenEntry {
  id: string;
  label: string;
  icon: string;
  category: 'token' | 'item' | 'gear';
  color: string;
}

export const ITEM_TOKENS: readonly ItemTokenEntry[] = [
  { id: 'sol', label: '$SOL', icon: '◎', category: 'token', color: '#00FF85' },
  { id: 'bonk', label: '$BONK', icon: '🐕', category: 'token', color: '#FFD166' },
  { id: 'wif', label: '$WIF', icon: '🎩', category: 'token', color: '#F8FAFC' },
  { id: 'jup', label: '$JUP', icon: '🪐', category: 'token', color: '#8DC63F' },
  { id: 'popcat', label: '$POPCAT', icon: '🐱', category: 'token', color: '#FFD166' },
  { id: 'red-candle', label: 'RED CANDLE', icon: '🚀', category: 'item', color: '#FF3B5C' },
  { id: 'rug-banana', label: 'RUG BANANA', icon: '🍌', category: 'item', color: '#FFD166' },
  { id: 'gas-shock', label: 'GAS SHOCK', icon: '⚡', category: 'item', color: '#00FF85' },
  { id: 'warp-turbo', label: 'WARP TURBO', icon: '🔥', category: 'item', color: '#FF3B5C' },
  { id: 'cg-shield', label: 'CG SHIELD', icon: '🛡️', category: 'item', color: '#8DC63F' },
  { id: 'liq-magnet', label: 'LIQ MAGNET', icon: '🧲', category: 'item', color: '#F8FAFC' },
  { id: 'pit-vipers', label: 'PIT VIPERS', icon: '🕶️', category: 'gear', color: '#FFD166' },
  { id: 'cg-crown', label: 'CG CROWN', icon: '👑', category: 'gear', color: '#FFD166' },
  { id: 'diamond-gloves', label: 'DIAMOND', icon: '💎', category: 'gear', color: '#00FF85' },
  { id: 'candy-rush', label: 'CANDY RUSH', icon: '🍬', category: 'item', color: '#8DC63F' },
  { id: 'jetpack', label: 'JET-PACK', icon: '🎒', category: 'gear', color: '#FF3B5C' },
] as const;

export const CLIP_FALLBACK_SPRITES: Record<ClipKey, string> = {
  lands: 'sprites/tracks/candy-street.png',
  tokenFuel: 'sprites/tracks/malecon-caribe.png',
  greenRace: 'sprites/tracks/selva-bioluminiscente.png',
  redCombat: 'sprites/tracks/bangkok-night.png',
  solanaSign: 'sprites/tracks/ruinas-andinas.png',
  walletPopup: 'sprites/tracks/ruinas-andinas.png',
  pvp: 'sprites/tracks/azoteas-nocturnas.png',
  backpackMobile: 'sprites/tracks/candy-street.png',
};
