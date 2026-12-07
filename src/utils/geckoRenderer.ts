import type { CollectibleId, Gecko, GeckoId } from '../types/game';

export type GeckoAnimState = 'IDLE' | 'RUN' | 'NITRO' | 'DRIFT' | 'HIT' | 'WIN';

export type GeckoSkinKey =
  | GeckoId
  | 'rookie'
  | 'caribeno'
  | 'selva'
  | 'rooftop'
  | 'andino'
  | 'bangkok';

export interface GeckoSkin {
  id: GeckoId;
  skin: string;
  skinDark: string;
  belly: string;
  spots: string;
  jacketPrimary: string;
  jacketTrim: string;
  sneakerMain: string;
  sneakerSole: string;
  wristband: string;
  visorFrame: string;
  visorLens: string;
  headgear?: 'fedora' | 'urban_cap' | 'none';
  headgearColor?: string;
  headgearAccent?: string;
  hasElectricStripes?: boolean;
}

export const GECKO_SKINS: Record<GeckoSkinKey, GeckoSkin> = {
  rookie_house: {
    id: 'rookie_house',
    skin: '#22c55e',
    skinDark: '#15803d',
    belly: '#bbf7d0',
    spots: '#f97316',
    jacketPrimary: '#0891b2',
    jacketTrim: '#9333ea',
    sneakerMain: '#0f172a',
    sneakerSole: '#22c55e',
    wristband: '#22d3ee',
    visorFrame: '#0f172a',
    visorLens: '#38bdf8',
    headgear: 'none',
  },
  rookie: {
    id: 'rookie_house',
    skin: '#22c55e',
    skinDark: '#15803d',
    belly: '#bbf7d0',
    spots: '#f97316',
    jacketPrimary: '#0891b2',
    jacketTrim: '#9333ea',
    sneakerMain: '#0f172a',
    sneakerSole: '#22c55e',
    wristband: '#22d3ee',
    visorFrame: '#0f172a',
    visorLens: '#38bdf8',
    headgear: 'none',
  },
  flow_caribeno: {
    id: 'flow_caribeno',
    skin: '#f59e0b',
    skinDark: '#b45309',
    belly: '#fef08a',
    spots: '#14b8a6',
    jacketPrimary: '#0d9488',
    jacketTrim: '#facc15',
    sneakerMain: '#1e293b',
    sneakerSole: '#2dd4bf',
    wristband: '#facc15',
    visorFrame: '#ec4899',
    visorLens: '#22d3ee',
    headgear: 'fedora',
    headgearColor: '#fef3c7',
    headgearAccent: '#14b8a6',
  },
  caribeno: {
    id: 'flow_caribeno',
    skin: '#f59e0b',
    skinDark: '#b45309',
    belly: '#fef08a',
    spots: '#14b8a6',
    jacketPrimary: '#0d9488',
    jacketTrim: '#facc15',
    sneakerMain: '#1e293b',
    sneakerSole: '#2dd4bf',
    wristband: '#facc15',
    visorFrame: '#ec4899',
    visorLens: '#22d3ee',
    headgear: 'fedora',
    headgearColor: '#fef3c7',
    headgearAccent: '#14b8a6',
  },
  selva_striker: {
    id: 'selva_striker',
    skin: '#10b981',
    skinDark: '#065f46',
    belly: '#d9f99d',
    spots: '#a3e635',
    jacketPrimary: '#14532d',
    jacketTrim: '#a3e635',
    sneakerMain: '#052e16',
    sneakerSole: '#bef264',
    wristband: '#a3e635',
    visorFrame: '#22c55e',
    visorLens: '#fde047',
    headgear: 'none',
    hasElectricStripes: true,
  },
  selva: {
    id: 'selva_striker',
    skin: '#10b981',
    skinDark: '#065f46',
    belly: '#d9f99d',
    spots: '#a3e635',
    jacketPrimary: '#14532d',
    jacketTrim: '#a3e635',
    sneakerMain: '#052e16',
    sneakerSole: '#bef264',
    wristband: '#a3e635',
    visorFrame: '#22c55e',
    visorLens: '#fde047',
    headgear: 'none',
    hasElectricStripes: true,
  },
  tarentola_rooftop: {
    id: 'tarentola_rooftop',
    skin: '#7e22ce',
    skinDark: '#4c1d95',
    belly: '#e9d5ff',
    spots: '#ec4899',
    jacketPrimary: '#1e1b4b',
    jacketTrim: '#ec4899',
    sneakerMain: '#090d16',
    sneakerSole: '#f472b6',
    wristband: '#f472b6',
    visorFrame: '#a855f7',
    visorLens: '#4ade80',
    headgear: 'urban_cap',
    headgearColor: '#3b0764',
    headgearAccent: '#ec4899',
  },
  rooftop: {
    id: 'tarentola_rooftop',
    skin: '#7e22ce',
    skinDark: '#4c1d95',
    belly: '#e9d5ff',
    spots: '#ec4899',
    jacketPrimary: '#1e1b4b',
    jacketTrim: '#ec4899',
    sneakerMain: '#090d16',
    sneakerSole: '#f472b6',
    wristband: '#f472b6',
    visorFrame: '#a855f7',
    visorLens: '#4ade80',
    headgear: 'urban_cap',
    headgearColor: '#3b0764',
    headgearAccent: '#ec4899',
  },
  condor_andino: {
    id: 'condor_andino',
    skin: '#94a3b8',
    skinDark: '#475569',
    belly: '#e0f2fe',
    spots: '#38bdf8',
    jacketPrimary: '#0369a1',
    jacketTrim: '#facc15',
    sneakerMain: '#0f172a',
    sneakerSole: '#facc15',
    wristband: '#facc15',
    visorFrame: '#facc15',
    visorLens: '#38bdf8',
    headgear: 'none',
  },
  andino: {
    id: 'condor_andino',
    skin: '#94a3b8',
    skinDark: '#475569',
    belly: '#e0f2fe',
    spots: '#38bdf8',
    jacketPrimary: '#0369a1',
    jacketTrim: '#facc15',
    sneakerMain: '#0f172a',
    sneakerSole: '#facc15',
    wristband: '#facc15',
    visorFrame: '#facc15',
    visorLens: '#38bdf8',
    headgear: 'none',
  },
  bangkok_tokay: {
    id: 'bangkok_tokay',
    skin: '#2563eb',
    skinDark: '#1e3a8a',
    belly: '#bfdbfe',
    spots: '#fb923c',
    jacketPrimary: '#090d16',
    jacketTrim: '#fb923c',
    sneakerMain: '#1e293b',
    sneakerSole: '#fb923c',
    wristband: '#fb923c',
    visorFrame: '#06b6d4',
    visorLens: '#f43f5e',
    headgear: 'none',
  },
  bangkok: {
    id: 'bangkok_tokay',
    skin: '#2563eb',
    skinDark: '#1e3a8a',
    belly: '#bfdbfe',
    spots: '#fb923c',
    jacketPrimary: '#090d16',
    jacketTrim: '#fb923c',
    sneakerMain: '#1e293b',
    sneakerSole: '#fb923c',
    wristband: '#fb923c',
    visorFrame: '#06b6d4',
    visorLens: '#f43f5e',
    headgear: 'none',
  },
};

export interface DrawAnimatedGeckoOptions {
  gecko?: Gecko;
  geckoId?: GeckoSkinKey;
  x: number;
  y: number;
  scale?: number;
  timeMs?: number;
  animFrame?: number;
  speedRatio?: number;
  state?: GeckoAnimState;
  driftDir?: -1 | 0 | 1;
  hasShield?: boolean;
  hasMagnet?: boolean;
  equippedCollectibleId?: CollectibleId | null;
}

function drawLimbSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawAnimatedGecko(
  ctx: CanvasRenderingContext2D,
  opts: DrawAnimatedGeckoOptions
) {
  const {
    gecko,
    geckoId,
    x,
    y,
    scale = 1,
    timeMs,
    animFrame = 0,
    speedRatio = 1,
    state = 'RUN',
    driftDir = 0,
    hasShield = false,
    hasMagnet = false,
    equippedCollectibleId = null,
  } = opts;

  const skinKey: GeckoSkinKey = gecko?.id ?? geckoId ?? 'rookie_house';
  const skin = GECKO_SKINS[skinKey] ?? GECKO_SKINS.rookie_house;

  const nowMs = typeof timeMs === 'number' ? timeMs : animFrame * 65;
  const clampedSpeed = Math.max(0.2, Math.min(1.8, speedRatio));

  // 8-phase gait cycle (0..8 continuous)
  const rate =
    state === 'IDLE'
      ? 0.0045
      : state === 'WIN'
      ? 0.009
      : state === 'NITRO'
      ? 0.022
      : 0.013 * clampedSpeed;
  const cycle8 = ((nowMs * rate) % 8 + 8) % 8;
  const phaseRad = (cycle8 / 8) * Math.PI * 2;

  // Periodic eye blink (~every 3.2s for 140ms)
  const blinkMod = nowMs % 3200;
  const isBlinking = blinkMod > 3060 || state === 'HIT';

  // Vertical bounce & forward torso lean
  let bobY = 0;
  let torsoLeanRad = 0;

  if (state === 'IDLE') {
    bobY = Math.sin(phaseRad) * 2.2;
    torsoLeanRad = 0.05;
  } else if (state === 'RUN') {
    bobY = -Math.abs(Math.sin(phaseRad)) * 3.2;
    torsoLeanRad = (12 * Math.PI) / 180; // ~12 deg forward
  } else if (state === 'NITRO') {
    bobY = -Math.abs(Math.sin(phaseRad)) * 2.4;
    torsoLeanRad = (24 * Math.PI) / 180; // ~24 deg aggressive sprint
  } else if (state === 'DRIFT') {
    bobY = -4;
    torsoLeanRad = (14 * Math.PI) / 180 + driftDir * 0.14;
  } else if (state === 'HIT') {
    bobY = Math.sin(nowMs * 0.03) * 3;
    torsoLeanRad = -0.22;
  } else if (state === 'WIN') {
    bobY = -Math.abs(Math.sin(phaseRad)) * 8;
    torsoLeanRad = -0.05;
  }

  ctx.save();
  ctx.translate(x, y + bobY);
  ctx.scale(scale, scale);

  if (state === 'HIT') {
    ctx.rotate(Math.sin(nowMs * 0.025) * 0.35);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 21 - bobY * 0.5, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Magnet & Shield auras
  if (hasMagnet) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (hasShield) {
    ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Nitro sprint trail
  if (state === 'NITRO') {
    const flamePulse = (Math.floor(cycle8) % 2 === 0 ? 1 : 0.75);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-34 * flamePulse, -6);
    ctx.lineTo(-27 * flamePulse, 1);
    ctx.lineTo(-36 * flamePulse, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.lineTo(-23 * flamePulse, -2);
    ctx.lineTo(-21 * flamePulse, 4);
    ctx.closePath();
    ctx.fill();
  }

  // Pivot around hip center (0, 6)
  ctx.save();
  ctx.translate(0, 6);

  // 1. ARTICULATED 4-SEGMENT TAIL (secondary sinusoidal physics)
  const tailFreq = state === 'NITRO' ? 0.024 : 0.011 * clampedSpeed;
  const tailAmp = state === 'NITRO' ? 2.4 : state === 'IDLE' ? 3.5 : 5.2;
  const tailStretch = state === 'NITRO' ? 1.32 : 1.0;

  let tx = -6;
  let ty = 1;
  const segLens = [7 * tailStretch, 7 * tailStretch, 6.5 * tailStretch, 6 * tailStretch];
  const segWidths = [6, 4.8, 3.6, 2.2];

  for (let i = 0; i < 4; i++) {
    const wave =
      state === 'NITRO'
        ? Math.sin(nowMs * tailFreq - i * 0.7) * (tailAmp * 0.45)
        : Math.sin(nowMs * tailFreq - i * 0.9) * (tailAmp * (0.45 + i * 0.2));
    const nx = tx - segLens[i];
    const ny = ty + (state === 'NITRO' ? wave * 0.45 : -1.2 + wave);
    drawLimbSegment(
      ctx,
      tx,
      ty,
      nx,
      ny,
      segWidths[i],
      i % 2 === 0 ? skin.skinDark : skin.skin
    );
    if (i === 1 || i === 2) {
      ctx.fillStyle = skin.spots;
      ctx.fillRect((tx + nx) * 0.5 - 1, (ty + ny) * 0.5 - 1, 2.2, 2.2);
    }
    tx = nx;
    ty = ny;
  }

  // Helper to draw an articulated leg + high-top sneaker + ground-contact sparks
  const drawLeg = (legPhase: number, isBack: boolean) => {
    const stride = state === 'IDLE' ? 0.15 : state === 'WIN' ? 0.25 : 1.0;
    const hipAngle = Math.sin(legPhase) * 0.72 * stride;
    const kneeBend = Math.max(0.15, (1 - Math.cos(legPhase)) * 0.65 * stride);

    const hipX = isBack ? -2 : 2;
    const hipY = 1;
    const thighLen = 7.5;
    const shinLen = 7.5;

    const kneeX = hipX + Math.sin(hipAngle) * thighLen;
    const kneeY = hipY + Math.cos(hipAngle) * thighLen;

    const shinAngle = hipAngle - kneeBend;
    const ankleX = kneeX + Math.sin(shinAngle) * shinLen;
    const ankleY = kneeY + Math.cos(shinAngle) * shinLen;

    const legColor = isBack ? skin.skinDark : skin.skin;
    drawLimbSegment(ctx, hipX, hipY, kneeX, kneeY, 4.2, legColor);
    drawLimbSegment(ctx, kneeX, kneeY, ankleX, ankleY, 3.6, legColor);

    // High-top sneaker
    ctx.save();
    ctx.translate(ankleX, ankleY);
    ctx.rotate(-shinAngle * 0.25);
    ctx.fillStyle = skin.sneakerMain;
    ctx.fillRect(-3.5, -2, 8.5, 4.5);
    ctx.fillStyle = skin.sneakerSole;
    ctx.fillRect(-3.5, 2.2, 9.2, 1.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1.5, -1, 2.2, 1.5);

    // Ground contact sparks when sole hits lowest point in RUN/NITRO
    const isGroundContact =
      (state === 'RUN' || state === 'NITRO') &&
      ankleY > 12.2 &&
      Math.cos(legPhase) > 0.45;
    if (isGroundContact) {
      ctx.fillStyle = state === 'NITRO' ? '#22c55e' : '#facc15';
      ctx.fillRect(-5, 3, 2.5, 2);
      ctx.fillRect(-8, 1.5, 2, 1.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6.5, 3.5, 1.5, 1.5);
    }
    ctx.restore();
  };

  // Back leg behind torso
  drawLeg(phaseRad + Math.PI, true);

  // Rotate torso & upper body
  ctx.save();
  ctx.rotate(torsoLeanRad);

  // Optional Solana Jet-Pack behind torso
  if (equippedCollectibleId === 'solana_jetpack') {
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(-10, -14, 6, 11);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-9, -12, 3, 4);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-9, -3, 4, 3);
  }

  // Back arm behind torso
  const drawArm = (armPhase: number, isBack: boolean) => {
    const swing =
      state === 'IDLE'
        ? Math.sin(armPhase) * 0.15
        : state === 'WIN'
        ? -2.3 + Math.sin(armPhase * 2) * 0.25
        : Math.sin(armPhase) * 0.85;
    const shX = isBack ? 3 : -1;
    const shY = -12;
    const upperLen = 6.5;
    const foreLen = 6;
    const elbowX = shX + Math.sin(swing) * upperLen;
    const elbowY = shY + Math.cos(swing) * upperLen;
    const handX = elbowX + Math.sin(swing + 0.55) * foreLen;
    const handY = elbowY + Math.cos(swing + 0.55) * foreLen;

    const armColor = isBack ? skin.skinDark : skin.skin;
    drawLimbSegment(ctx, shX, shY, elbowX, elbowY, 3.2, armColor);
    drawLimbSegment(ctx, elbowX, elbowY, handX, handY, 2.8, armColor);

    // Neon wristband
    ctx.fillStyle = skin.wristband;
    ctx.fillRect(handX - 2, handY - 2, 3.6, 3.2);

    // Diamond Hands Gloves if equipped
    if (equippedCollectibleId === 'diamond_hands_gloves') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(handX - 2.2, handY - 1.5, 4.2, 4);
    }
  };

  drawArm(phaseRad, true);

  // 2. TORSO WITH SPORTY JACKET
  ctx.fillStyle = skin.jacketPrimary;
  ctx.beginPath();
  ctx.roundRect(-6.5, -14.5, 13, 15.5, 3.5);
  ctx.fill();

  // Jacket collar & stripe trim
  ctx.fillStyle = skin.jacketTrim;
  ctx.fillRect(-2, -14.5, 4.5, 15);
  ctx.fillRect(-6.5, -15, 13, 2.5);

  // Belly peek / zipper
  ctx.fillStyle = skin.belly;
  ctx.fillRect(0.5, -12, 2, 11);

  // Electric stripes for Selva Striker
  if (skin.hasElectricStripes) {
    ctx.fillStyle = '#bef264';
    ctx.fillRect(-5.5, -10, 3, 2);
    ctx.fillRect(-5.5, -5, 3, 2);
  }

  // Neon Cyber-Scarf if equipped
  if (equippedCollectibleId === 'neon_cyber_scarf') {
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(-7, -15.5, 14, 3.5);
    ctx.fillRect(-13, -14, 7, 3);
  }

  // 3. EXPRESSIVE HEAD & EQUIPMENT SLOTS
  ctx.save();
  ctx.translate(1.5, -19.5);
  ctx.rotate(-torsoLeanRad * 0.35);

  // Head base
  ctx.fillStyle = skin.skin;
  ctx.beginPath();
  ctx.roundRect(-8, -7, 18, 12.5, 4.5);
  ctx.fill();

  // Snout
  ctx.fillStyle = skin.skin;
  ctx.beginPath();
  ctx.roundRect(6, -4.5, 7.5, 8.5, 3);
  ctx.fill();

  // Jaw / belly accent
  ctx.fillStyle = skin.belly;
  ctx.fillRect(-4, 2.5, 15, 2.8);

  // Head spots
  ctx.fillStyle = skin.spots;
  ctx.fillRect(-5.5, -5.5, 3, 2.5);
  ctx.fillRect(-1.5, -6, 2.5, 2);

  // Eyes (with periodic blink)
  if (isBlinking) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(1, -2.5, 4.5, 1.5);
    ctx.fillRect(7.5, -2.5, 4, 1.5);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -4.2, 4.5, 4.2);
    ctx.fillRect(7.5, -4.2, 4, 4.2);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(3.2, -3.2, 2, 2.4);
    ctx.fillRect(9.2, -3.2, 2, 2.4);
  }

  // Neon glasses / Visor (or Golden Pit Vipers if equipped)
  if (equippedCollectibleId === 'golden_pit_vipers') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0.5, -4.8, 12.5, 4.5);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(1.5, -3.8, 4.2, 2.6);
    ctx.fillRect(7.5, -3.8, 4.2, 2.6);
  } else {
    ctx.strokeStyle = skin.visorFrame;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(0.5, -4.6, 5.2, 4.6);
    ctx.strokeRect(7, -4.6, 4.8, 4.6);
    ctx.fillStyle = `${skin.visorLens}44`;
    ctx.fillRect(0.8, -4.3, 4.6, 4);
    ctx.fillRect(7.3, -4.3, 4.2, 4);
  }

  // Headgear slot (positioned above eyes so face is never covered!)
  if (equippedCollectibleId === 'la_familia_fedora') {
    // Official La Familia Fedora (@LaFamilia_so) — crisp white fedora with dark ribbon
    // Brim shadow / bottom edge
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-11, -6.9, 23, 1);
    // Main brim
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-11, -8.5, 23, 1.8);
    // Brim highlight
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, -8.5, 21, 0.8);
    // Crown main body
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-6.5, -14.5, 13, 6.2);
    // Crown highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5.5, -14.5, 10, 2);
    // Crown crease shadow
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-2.5, -14.5, 5, 1);
    // Dark hat ribbon
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-6.5, -10.5, 13, 2);
  } else if (equippedCollectibleId === 'coingecko_crown') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-6, -7.2);
    ctx.lineTo(-6, -13.5);
    ctx.lineTo(-2, -10.2);
    ctx.lineTo(1, -14.5);
    ctx.lineTo(4, -10.2);
    ctx.lineTo(8, -13.5);
    ctx.lineTo(8, -7.2);
    ctx.closePath();
    ctx.fill();
  } else if (skin.headgear === 'fedora') {
    ctx.fillStyle = skin.headgearColor ?? '#fef3c7';
    ctx.fillRect(-10, -8.2, 21, 2.2);
    ctx.fillRect(-6, -13.8, 12, 5.8);
    ctx.fillStyle = skin.headgearAccent ?? '#14b8a6';
    ctx.fillRect(-6, -10.2, 12, 1.8);
  } else if (skin.headgear === 'urban_cap') {
    ctx.fillStyle = skin.headgearColor ?? '#3b0764';
    ctx.fillRect(-7.5, -11.5, 15, 4.8);
    ctx.fillStyle = skin.headgearAccent ?? '#ec4899';
    ctx.fillRect(2, -8.2, 10, 2);
  }

  ctx.restore(); // end head

  // Front arm in front of torso (opposite front leg)
  drawArm(phaseRad + Math.PI, false);

  ctx.restore(); // end torso

  // Front leg in front of torso
  drawLeg(phaseRad, false);

  ctx.restore(); // end hip pivot
  ctx.restore(); // end root
}
