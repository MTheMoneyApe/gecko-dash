import type { CollectibleId, Gecko } from '../types/game';

export interface DrawGeckoSpriteOptions {
  gecko: Gecko;
  x: number;
  y: number;
  scale?: number;
  animFrame?: number;
  isNitro?: boolean;
  isJumping?: boolean;
  isSpinning?: boolean;
  hasShield?: boolean;
  hasMagnet?: boolean;
  equippedCollectibleId?: CollectibleId | null;
}

/**
 * 16-bit animated pixel-art Gecko renderer faithful to each PFP.
 * Supports 4-frame running cycle, Nitro tilt & trail, jump pose,
 * spin effect, and equipped collectibles.
 */
export function drawDetailedPixelGecko(
  ctx: CanvasRenderingContext2D,
  opts: DrawGeckoSpriteOptions
) {
  const {
    gecko,
    x,
    y,
    scale = 3.2,
    animFrame = 0,
    isNitro = false,
    isJumping = false,
    isSpinning = false,
    hasShield = false,
    hasMagnet = false,
    equippedCollectibleId = null,
  } = opts;

  const s = scale;
  const frame4 = Math.floor(Math.abs(animFrame)) % 4;
  const bob = isJumping ? -3 * s : (frame4 === 1 || frame4 === 3 ? -0.6 * s : 0);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  // Spin when hit by missile or banana
  if (isSpinning) {
    ctx.rotate((animFrame * 0.6) % (Math.PI * 2));
  } else if (isNitro) {
    // Forward tilt during Nitro
    ctx.rotate(-0.08);
  }

  // Magnet aura
  if (hasMagnet) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10 * s, -8 * s, 23 * s, 17 * s);
  }

  // CoinGecko Shield aura
  if (hasShield) {
    ctx.fillStyle = 'rgba(34, 197, 94, 0.22)';
    ctx.fillRect(-10 * s, -8 * s, 24 * s, 17 * s);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10 * s, -8 * s, 24 * s, 17 * s);
  }

  // Nitro exhaust flame
  if (isNitro) {
    ctx.fillStyle = frame4 % 2 === 0 ? '#22c55e' : '#9333ea';
    ctx.fillRect(-13 * s, 1 * s, 7 * s, 3.5 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10 * s, 2 * s, 4 * s, 1.5 * s);
  }

  // Determine skin & outfit palette per PFP
  let skin = '#22c55e';
  let skinDark = '#15803d';
  let belly = '#bbf7d0';
  let spotColor = '#f97316';
  let visorFrame = gecko.palette.visorFrame;
  let visorLens = gecko.palette.visorLens;

  switch (gecko.id) {
    case 'rookie_house':
      skin = '#22c55e';
      skinDark = '#166534';
      belly = '#dcfce7';
      spotColor = '#4ade80';
      visorFrame = '#0f172a';
      visorLens = '#38bdf8';
      break;
    case 'flow_caribeno':
      skin = '#22c55e';
      skinDark = '#15803d';
      belly = '#fef08a';
      spotColor = '#f97316';
      visorFrame = '#ec4899';
      visorLens = '#22d3ee';
      break;
    case 'selva_striker':
      skin = '#65a30d';
      skinDark = '#3f6212';
      belly = '#d9f99d';
      spotColor = '#14532d';
      visorFrame = '#22c55e';
      visorLens = '#f97316';
      break;
    case 'condor_andino':
      skin = '#10b981';
      skinDark = '#047857';
      belly = '#a7f3d0';
      spotColor = '#065f46';
      visorFrame = '#9333ea';
      visorLens = '#f97316';
      break;
    case 'bangkok_tokay':
      skin = '#2563eb';
      skinDark = '#1e40af';
      belly = '#93c5fd';
      spotColor = '#ea580c';
      visorFrame = '#ec4899';
      visorLens = '#22d3ee';
      break;
    case 'tarentola_rooftop':
      skin = '#78716c';
      skinDark = '#57534e';
      belly = '#d6d3d1';
      spotColor = '#44403c';
      visorFrame = '#22c55e';
      visorLens = '#22d3ee';
      break;
  }

  // Override Pit Vipers if Golden Pit Vipers collectible is equipped
  if (equippedCollectibleId === 'golden_pit_vipers') {
    visorFrame = '#facc15';
    visorLens = '#fde047';
  }

  // 4-frame articulated tail wag
  const tailOffsets = [0, 1 * s, 0.5 * s, -0.8 * s];
  const tailY = tailOffsets[frame4];
  ctx.fillStyle = skinDark;
  ctx.fillRect(-8 * s, 2 * s + tailY, 3 * s, 2 * s);
  ctx.fillStyle = skin;
  ctx.fillRect(-5.5 * s, 1.5 * s + tailY * 0.5, 4 * s, 2.5 * s);
  ctx.fillStyle = spotColor;
  ctx.fillRect(-7 * s, 2.3 * s + tailY, 1.2 * s, 1.2 * s);

  // 4-frame articulated legs
  const backLegX = [-2.5, -1, -2, -3][frame4] * s;
  const frontLegX = [3.5, 4.8, 3.2, 2.2][frame4] * s;
  const legLift = frame4 === 1 || frame4 === 3 ? -0.6 * s : 0;

  // Back leg + paw
  ctx.fillStyle = skinDark;
  ctx.fillRect(backLegX, 5 * s + legLift, 2.2 * s, 2.5 * s);
  // Front leg + paw
  ctx.fillStyle = skin;
  ctx.fillRect(frontLegX, 5 * s - legLift, 2.2 * s, 2.5 * s);

  // Diamond Hands Gloves on paws if equipped
  if (equippedCollectibleId === 'diamond_hands_gloves') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(backLegX - 0.3 * s, 6.8 * s + legLift, 2.8 * s, 1.4 * s);
    ctx.fillRect(frontLegX - 0.3 * s, 6.8 * s - legLift, 2.8 * s, 1.4 * s);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(frontLegX + 0.5 * s, 7 * s - legLift, 1 * s, 0.8 * s);
  }

  // Solana Jet-Pack on back (behind torso/shirt)
  if (equippedCollectibleId === 'solana_jetpack') {
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(-4.5 * s, -1 * s, 3 * s, 5 * s);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-4 * s, 0, 2 * s, 2 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4.8 * s, 3.8 * s, 1.2 * s, 1.5 * s);
  }

  // Torso base
  ctx.fillStyle = skin;
  ctx.fillRect(-2 * s, 0, 7.5 * s, 5.2 * s);
  ctx.fillStyle = belly;
  ctx.fillRect(-1 * s, 3.8 * s, 5.5 * s, 1.4 * s);

  // Outfit & cultural traits on torso
  if (gecko.id === 'flow_caribeno') {
    // Red floral Hawaiian shirt + gold chain
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-2 * s, 0.5 * s, 7.2 * s, 4.5 * s);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-0.5 * s, 1.5 * s, 1.2 * s, 1.2 * s);
    ctx.fillRect(2.5 * s, 2.5 * s, 1.2 * s, 1.2 * s);
    // Gold chain
    ctx.fillStyle = '#facc15';
    ctx.fillRect(2.8 * s, 0.4 * s, 2.4 * s, 1 * s);
  } else if (gecko.id === 'selva_striker') {
    // Foliage camo vest
    ctx.fillStyle = '#365314';
    ctx.fillRect(-2 * s, 0.4 * s, 7 * s, 4.4 * s);
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(-1 * s, 1.2 * s, 2 * s, 1.2 * s);
    ctx.fillRect(2.2 * s, 2.2 * s, 1.8 * s, 1.2 * s);
  } else if (gecko.id === 'condor_andino') {
    // Andean poncho + black feather collar
    ctx.fillStyle = '#7e22ce';
    ctx.fillRect(-2.2 * s, 0.5 * s, 7.6 * s, 4.6 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-2.2 * s, 3.2 * s, 7.6 * s, 0.9 * s);
    // Black feather collar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2 * s, 0, 3.6 * s, 1.4 * s);
  } else if (gecko.id === 'bangkok_tokay') {
    // Dark hoodie + neon cyan/magenta neck markings
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-2.2 * s, 0.4 * s, 7.4 * s, 4.6 * s);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(3.2 * s, 0.2 * s, 1.5 * s, 1.2 * s);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(1.8 * s, 0.4 * s, 1.2 * s, 1 * s);
  } else if (gecko.id === 'tarentola_rooftop') {
    // Techwear jacket + neck headphones
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-2.2 * s, 0.4 * s, 7.4 * s, 4.6 * s);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-1.2 * s, 1.8 * s, 3.5 * s, 0.8 * s);
    // Headphones around neck
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(2.8 * s, 0.1 * s, 2.2 * s, 1.4 * s);
  } else {
    // Rookie spots
    ctx.fillStyle = spotColor;
    ctx.fillRect(0, 0.8 * s, 1.5 * s, 1.5 * s);
    ctx.fillRect(2.8 * s, 1.5 * s, 1.4 * s, 1.4 * s);
  }

  // Neon Cyber-Scarf flowing behind neck if equipped
  if (equippedCollectibleId === 'neon_cyber_scarf') {
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(2.5 * s, -0.2 * s, 3 * s, 1.5 * s);
    ctx.fillRect(-5 * s, -0.8 * s + tailY * 0.4, 7.5 * s, 1.2 * s);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(-6 * s, -0.5 * s + tailY * 0.5, 2.5 * s, 1 * s);
  }

  // Head
  ctx.fillStyle = skin;
  ctx.fillRect(4.8 * s, -2.5 * s, 6.2 * s, 5.5 * s);
  // Snout
  ctx.fillStyle = belly;
  ctx.fillRect(9.2 * s, 1 * s, 2 * s, 2 * s);
  // Skin spots on head/cheek
  ctx.fillStyle = spotColor;
  ctx.fillRect(5.2 * s, 0.8 * s, 1.2 * s, 1.2 * s);

  // Visible eyes ABOVE Pit Viper glasses
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(6 * s, -3.5 * s, 2 * s, 1.5 * s);
  ctx.fillRect(8.5 * s, -3.5 * s, 2 * s, 1.5 * s);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(7 * s, -3 * s, 1 * s, 1 * s);
  ctx.fillRect(9.5 * s, -3 * s, 1 * s, 1 * s);

  // Pit Viper Neon Sunglasses
  ctx.fillStyle = visorFrame;
  ctx.fillRect(5.4 * s, -2 * s, 6.2 * s, 2.2 * s);
  ctx.fillStyle = visorLens;
  ctx.fillRect(5.9 * s, -1.6 * s, 5.2 * s, 1.4 * s);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(6.4 * s, -1.5 * s, 1.4 * s, 0.5 * s);

  // Headwear per PFP
  if (gecko.id === 'flow_caribeno') {
    // Straw hat with multicolor band
    ctx.fillStyle = '#eab308';
    ctx.fillRect(3.5 * s, -4.5 * s, 8.8 * s, 1.2 * s); // brim
    ctx.fillRect(4.8 * s, -6.5 * s, 6 * s, 2 * s); // crown
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(4.8 * s, -5 * s, 2 * s, 0.8 * s);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(6.8 * s, -5 * s, 2 * s, 0.8 * s);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(8.8 * s, -5 * s, 2 * s, 0.8 * s);
  } else if (gecko.id === 'selva_striker') {
    // Camo bandana
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(4.8 * s, -4.6 * s, 6.2 * s, 1.4 * s);
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(5.5 * s, -4.4 * s, 2 * s, 0.9 * s);
    ctx.fillRect(3.5 * s, -4.2 * s, 1.5 * s, 1 * s); // bandana tail
  } else if (gecko.id === 'condor_andino') {
    // Andean chullo with earflaps
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(4.6 * s, -5.8 * s, 6.4 * s, 2.4 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(4.6 * s, -4.4 * s, 6.4 * s, 0.9 * s);
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(4.4 * s, -3.5 * s, 1.4 * s, 2.8 * s); // earflap
  } else if (gecko.id === 'bangkok_tokay') {
    // Purple bandana
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(4.8 * s, -4.7 * s, 6.2 * s, 1.5 * s);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(3.3 * s, -4.3 * s, 1.6 * s, 1.1 * s);
  } else if (gecko.id === 'tarentola_rooftop') {
    // Black knit beanie
    ctx.fillStyle = '#18181b';
    ctx.fillRect(4.6 * s, -5.8 * s, 6.2 * s, 2.4 * s);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(4.6 * s, -4.2 * s, 6.2 * s, 0.9 * s);
  }

  // CoinGecko Crown on top if equipped
  if (equippedCollectibleId === 'coingecko_crown') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5.4 * s, -7.8 * s, 5 * s, 1.8 * s);
    ctx.fillRect(5.4 * s, -9 * s, 1.2 * s, 1.2 * s);
    ctx.fillRect(7.3 * s, -9 * s, 1.2 * s, 1.2 * s);
    ctx.fillRect(9.2 * s, -9 * s, 1.2 * s, 1.2 * s);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(7.4 * s, -7.4 * s, 1 * s, 1 * s);
  }

  // La Familia Fedora (@LaFamilia_so): white fedora, black ribbon, white outline, Spanish flag (red-yellow-red) on side
  if (equippedCollectibleId === 'la_familia_fedora') {
    // Crisp white outline & brim
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3.2 * s, -5.0 * s, 9.4 * s, 1.4 * s); // wide brim
    ctx.fillRect(4.6 * s, -7.6 * s, 6.4 * s, 2.7 * s); // crown
    // Subtle light-grey shading for 16-bit fedora crease
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(6.4 * s, -7.8 * s, 2.8 * s, 0.7 * s);
    // Black ribbon band
    ctx.fillStyle = '#090d16';
    ctx.fillRect(4.6 * s, -5.8 * s, 6.4 * s, 0.9 * s);
    // Spanish flag detail (red - yellow - red) on the side of the ribbon
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(5.1 * s, -6.0 * s, 2.1 * s, 0.45 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5.1 * s, -5.55 * s, 2.1 * s, 0.45 * s);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(5.1 * s, -5.1 * s, 2.1 * s, 0.45 * s);
  }

  ctx.restore();
}
