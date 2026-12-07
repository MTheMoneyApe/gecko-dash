import type { CollectibleId, Gecko, GeckoId } from '../types/game';
import { GRAPHICS_PRESETS, type GraphicsTier } from './graphicsQuality';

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

const OUTLINE = '#090D16';

export const GECKO_SKINS: Record<GeckoSkinKey, GeckoSkin> = {
  // 1. Rookie House Gecko (/pfp.png): lime-green skin, orange spots, teal/purple jacket, cyan-purple cap, pink-orange Pit Vipers
  rookie_house: {
    id: 'rookie_house',
    skin: '#4ADE80',
    skinDark: '#16A34A',
    belly: '#BEF264',
    spots: '#F97316',
    jacketPrimary: '#0D9488',
    jacketTrim: '#9333EA',
    sneakerMain: '#0F172A',
    sneakerSole: '#2DD4BF',
    wristband: '#22D3EE',
    visorFrame: '#EC4899',
    visorLens: '#F97316',
    headgear: 'urban_cap',
    headgearColor: '#2DD4BF',
    headgearAccent: '#A855F7',
  },
  rookie: {
    id: 'rookie_house',
    skin: '#4ADE80',
    skinDark: '#16A34A',
    belly: '#BEF264',
    spots: '#F97316',
    jacketPrimary: '#0D9488',
    jacketTrim: '#9333EA',
    sneakerMain: '#0F172A',
    sneakerSole: '#2DD4BF',
    wristband: '#22D3EE',
    visorFrame: '#EC4899',
    visorLens: '#F97316',
    headgear: 'urban_cap',
    headgearColor: '#2DD4BF',
    headgearAccent: '#A855F7',
  },
  // 2. El Flow Caribeño (/geckos/flow-caribeno.png): tropical green, yellow-green belly, orange-gold spots, Hawaiian shirt, straw fedora, pink-cyan Pit Vipers
  flow_caribeno: {
    id: 'flow_caribeno',
    skin: '#22C55E',
    skinDark: '#15803D',
    belly: '#FEF08A',
    spots: '#F59E0B',
    jacketPrimary: '#EA580C',
    jacketTrim: '#FACC15',
    sneakerMain: '#1E293B',
    sneakerSole: '#2DD4BF',
    wristband: '#FACC15',
    visorFrame: '#EC4899',
    visorLens: '#22D3EE',
    headgear: 'fedora',
    headgearColor: '#FDE68A',
    headgearAccent: '#EC4899',
  },
  caribeno: {
    id: 'flow_caribeno',
    skin: '#22C55E',
    skinDark: '#15803D',
    belly: '#FEF08A',
    spots: '#F59E0B',
    jacketPrimary: '#EA580C',
    jacketTrim: '#FACC15',
    sneakerMain: '#1E293B',
    sneakerSole: '#2DD4BF',
    wristband: '#FACC15',
    visorFrame: '#EC4899',
    visorLens: '#22D3EE',
    headgear: 'fedora',
    headgearColor: '#FDE68A',
    headgearAccent: '#EC4899',
  },
  // 3. Selva Striker (/geckos/selva-striker.png): olive-jungle green, pale lime belly, amber spots, camo vest & bandana, green-orange Pit Vipers
  selva_striker: {
    id: 'selva_striker',
    skin: '#65A30D',
    skinDark: '#3F6212',
    belly: '#D9F99D',
    spots: '#F59E0B',
    jacketPrimary: '#365314',
    jacketTrim: '#84CC16',
    sneakerMain: '#1A2E05',
    sneakerSole: '#BEF264',
    wristband: '#A3E635',
    visorFrame: '#22C55E',
    visorLens: '#F97316',
    headgear: 'urban_cap',
    headgearColor: '#3F6212',
    headgearAccent: '#84CC16',
    hasElectricStripes: true,
  },
  selva: {
    id: 'selva_striker',
    skin: '#65A30D',
    skinDark: '#3F6212',
    belly: '#D9F99D',
    spots: '#F59E0B',
    jacketPrimary: '#365314',
    jacketTrim: '#84CC16',
    sneakerMain: '#1A2E05',
    sneakerSole: '#BEF264',
    wristband: '#A3E635',
    visorFrame: '#22C55E',
    visorLens: '#F97316',
    headgear: 'urban_cap',
    headgearColor: '#3F6212',
    headgearAccent: '#84CC16',
    hasElectricStripes: true,
  },
  // 4. Tarentola Rooftop (/geckos/tarentola-rooftop.png): sandy taupe-olive, cream belly, dark brown spots, charcoal beanie, brown-white skate jacket, lime-cyan Pit Vipers
  tarentola_rooftop: {
    id: 'tarentola_rooftop',
    skin: '#A8A29E',
    skinDark: '#57534E',
    belly: '#E7E5E4',
    spots: '#44403C',
    jacketPrimary: '#57534E',
    jacketTrim: '#F8FAFC',
    sneakerMain: '#18181B',
    sneakerSole: '#84CC16',
    wristband: '#84CC16',
    visorFrame: '#84CC16',
    visorLens: '#22D3EE',
    headgear: 'urban_cap',
    headgearColor: '#27272A',
    headgearAccent: '#84CC16',
  },
  rooftop: {
    id: 'tarentola_rooftop',
    skin: '#A8A29E',
    skinDark: '#57534E',
    belly: '#E7E5E4',
    spots: '#44403C',
    jacketPrimary: '#57534E',
    jacketTrim: '#F8FAFC',
    sneakerMain: '#18181B',
    sneakerSole: '#84CC16',
    wristband: '#84CC16',
    visorFrame: '#84CC16',
    visorLens: '#22D3EE',
    headgear: 'urban_cap',
    headgearColor: '#27272A',
    headgearAccent: '#84CC16',
  },
  // 5. Cóndor Andino (/geckos/condor-andino.png): emerald-jade skin, bright lime belly, Andean chullo, dark feather poncho, sunset purple-gold Pit Vipers
  condor_andino: {
    id: 'condor_andino',
    skin: '#10B981',
    skinDark: '#047857',
    belly: '#86EFAC',
    spots: '#065F46',
    jacketPrimary: '#1E293B',
    jacketTrim: '#F59E0B',
    sneakerMain: '#0F172A',
    sneakerSole: '#FACC15',
    wristband: '#FACC15',
    visorFrame: '#A855F7',
    visorLens: '#FACC15',
    headgear: 'urban_cap',
    headgearColor: '#DC2626',
    headgearAccent: '#F59E0B',
  },
  andino: {
    id: 'condor_andino',
    skin: '#10B981',
    skinDark: '#047857',
    belly: '#86EFAC',
    spots: '#065F46',
    jacketPrimary: '#1E293B',
    jacketTrim: '#F59E0B',
    sneakerMain: '#0F172A',
    sneakerSole: '#FACC15',
    wristband: '#FACC15',
    visorFrame: '#A855F7',
    visorLens: '#FACC15',
    headgear: 'urban_cap',
    headgearColor: '#DC2626',
    headgearAccent: '#F59E0B',
  },
  // 6. Bangkok Tokay (/geckos/bangkok-tokay.png): Tokay slate-blue skin, cyan belly, bright orange-red spots, black neon hoodie, purple headband, pink-magenta Pit Vipers
  bangkok_tokay: {
    id: 'bangkok_tokay',
    skin: '#38BDF8',
    skinDark: '#0284C7',
    belly: '#BAE6FD',
    spots: '#F97316',
    jacketPrimary: '#111827',
    jacketTrim: '#22D3EE',
    sneakerMain: '#0F172A',
    sneakerSole: '#EC4899',
    wristband: '#22D3EE',
    visorFrame: '#EC4899',
    visorLens: '#C084FC',
    headgear: 'urban_cap',
    headgearColor: '#9333EA',
    headgearAccent: '#22D3EE',
  },
  bangkok: {
    id: 'bangkok_tokay',
    skin: '#38BDF8',
    skinDark: '#0284C7',
    belly: '#BAE6FD',
    spots: '#F97316',
    jacketPrimary: '#111827',
    jacketTrim: '#22D3EE',
    sneakerMain: '#0F172A',
    sneakerSole: '#EC4899',
    wristband: '#22D3EE',
    visorFrame: '#EC4899',
    visorLens: '#C084FC',
    headgear: 'urban_cap',
    headgearColor: '#9333EA',
    headgearAccent: '#22D3EE',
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
  runPhase?: number;
  phaseOffset?: number;
  state?: GeckoAnimState;
  driftDir?: -1 | 0 | 1;
  hasShield?: boolean;
  hasMagnet?: boolean;
  equippedCollectibleId?: CollectibleId | null;
  graphicsTier?: GraphicsTier;
}

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = true
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (outline) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
}

function drawPixelSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color: string
) {
  // 2px dark pixel-art outline pass
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = width + 4;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(Math.round(x1), Math.round(y1));
  ctx.lineTo(Math.round(x2), Math.round(y2));
  ctx.stroke();

  // Inner fill pass
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(Math.round(x1), Math.round(y1));
  ctx.lineTo(Math.round(x2), Math.round(y2));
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
    runPhase,
    phaseOffset = 0,
    state = 'RUN',
    driftDir = 0,
    hasShield = false,
    hasMagnet = false,
    equippedCollectibleId = null,
    graphicsTier = '32bit',
  } = opts;

  const neonShadowBlur = GRAPHICS_PRESETS[graphicsTier].shadowBlur;

  const skinKey: GeckoSkinKey = gecko?.id ?? geckoId ?? 'rookie_house';
  const skin = GECKO_SKINS[skinKey] ?? GECKO_SKINS.rookie_house;

  const nowMs = typeof timeMs === 'number' ? timeMs : animFrame * 65;
  const clampedSpeed = Math.max(0.2, Math.min(2.2, speedRatio));

  // Synchronize gait phase with real speed when runPhase is supplied
  let phaseRad: number;
  if (typeof runPhase === 'number' && (state === 'RUN' || state === 'NITRO' || state === 'DRIFT')) {
    phaseRad = runPhase + phaseOffset;
  } else {
    const rate =
      state === 'IDLE'
        ? 0.0045
        : state === 'WIN'
        ? 0.009
        : state === 'NITRO'
        ? 0.022
        : 0.013 * clampedSpeed;
    const cycle8 = ((nowMs * rate) % 8 + 8) % 8;
    phaseRad = (cycle8 / 8) * Math.PI * 2 + phaseOffset;
  }

  // Periodic eye blink (~every 3.2s for 140ms)
  const blinkMod = (nowMs + phaseOffset * 400) % 3200;
  const isBlinking = blinkMod > 3060 || state === 'HIT';

  // Vertical bounce & forward sprint torso lean (~12 deg normal, ~18 deg Nitro)
  let bobY = 0;
  let torsoLeanRad = 0;

  if (state === 'IDLE') {
    bobY = Math.sin(phaseRad) * 1.8;
    torsoLeanRad = 0.04;
  } else if (state === 'RUN') {
    bobY = -Math.abs(Math.sin(phaseRad)) * 3.0;
    torsoLeanRad = (12 * Math.PI) / 180; // ~12 deg forward
  } else if (state === 'NITRO') {
    bobY = -Math.abs(Math.sin(phaseRad)) * 2.4;
    torsoLeanRad = (18 * Math.PI) / 180; // ~18 deg Nitro sprint lean
  } else if (state === 'DRIFT') {
    bobY = -3;
    torsoLeanRad = (13 * Math.PI) / 180 + driftDir * 0.14;
  } else if (state === 'HIT') {
    bobY = Math.sin(nowMs * 0.03) * 3;
    torsoLeanRad = -0.22;
  } else if (state === 'WIN') {
    bobY = -Math.abs(Math.sin(phaseRad)) * 7;
    torsoLeanRad = -0.05;
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y + bobY));
  ctx.scale(scale, scale);

  if (state === 'HIT') {
    ctx.rotate(Math.sin(nowMs * 0.025) * 0.35);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.fillRect(-15, Math.round(19 - bobY * 0.5), 30, 5);

  // Magnet & Shield auras
  if (hasMagnet) {
    ctx.save();
    if (neonShadowBlur > 0) {
      ctx.shadowBlur = neonShadowBlur;
      ctx.shadowColor = '#38BDF8';
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-24, -24, 48, 48);
    ctx.restore();
  }
  if (hasShield) {
    ctx.save();
    if (neonShadowBlur > 0) {
      ctx.shadowBlur = neonShadowBlur;
      ctx.shadowColor = '#22C55E';
    }
    ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 2;
    ctx.fillRect(-26, -26, 52, 52);
    ctx.strokeRect(-26, -26, 52, 52);
    ctx.restore();
  }

  // Nitro sprint trail (pixelated 16-bit flame)
  if (state === 'NITRO') {
    const flamePulse = Math.floor(phaseRad * 2) % 2 === 0 ? 1 : 0.75;
    ctx.save();
    if (neonShadowBlur > 0) {
      ctx.shadowBlur = neonShadowBlur;
      ctx.shadowColor = '#22C55E';
    }
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(-34 * flamePulse, -4, 22 * flamePulse, 4);
    ctx.fillRect(-28 * flamePulse, 1, 16 * flamePulse, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-22 * flamePulse, -2, 12 * flamePulse, 4);
    ctx.restore();
  }

  // Pivot around hip center (0, 6)
  ctx.save();
  ctx.translate(0, 6);

  // 1. ARTICULATED 4-SEGMENT PIXEL TAIL
  const tailFreq = state === 'NITRO' ? 0.024 : 0.011 * clampedSpeed;
  const tailAmp = state === 'NITRO' ? 2.2 : state === 'IDLE' ? 3.0 : 4.5;
  const tailStretch = state === 'NITRO' ? 1.28 : 1.0;

  let tx = -6;
  let ty = 1;
  const segLens = [7 * tailStretch, 7 * tailStretch, 6 * tailStretch, 5.5 * tailStretch];
  const segWidths = [6, 5, 4, 2];

  for (let i = 0; i < 4; i++) {
    const wave =
      state === 'NITRO'
        ? Math.sin(nowMs * tailFreq + phaseOffset - i * 0.7) * (tailAmp * 0.45)
        : Math.sin(nowMs * tailFreq + phaseOffset - i * 0.9) * (tailAmp * (0.45 + i * 0.2));
    const nx = tx - segLens[i];
    const ny = ty + (state === 'NITRO' ? wave * 0.45 : -1 + wave);
    drawPixelSegment(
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
      ctx.fillRect(Math.round((tx + nx) * 0.5 - 1), Math.round((ty + ny) * 0.5 - 1), 2, 2);
    }
    tx = nx;
    ty = ny;
  }

  // 2. ARTICULATED PIXEL LEGS & HIGH-TOP SNEAKERS
  const drawLeg = (legPhase: number, isBack: boolean) => {
    const stride = state === 'IDLE' ? 0.14 : state === 'WIN' ? 0.22 : 1.05;
    const hipAngle = Math.sin(legPhase) * 0.78 * stride;
    const kneeBend = Math.max(0.18, (1 - Math.cos(legPhase)) * 0.68 * stride);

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
    drawPixelSegment(ctx, hipX, hipY, kneeX, kneeY, 4, legColor);
    drawPixelSegment(ctx, kneeX, kneeY, ankleX, ankleY, 3, legColor);

    // High-top sneaker with 2px dark outline
    ctx.save();
    ctx.translate(Math.round(ankleX), Math.round(ankleY));
    ctx.rotate(-shinAngle * 0.22);
    pxRect(ctx, -3, -2, 8, 5, skin.sneakerMain, true);
    ctx.fillStyle = skin.sneakerSole;
    ctx.fillRect(-3, 2, 9, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(1, -1, 3, 2);

    // Ground contact sparks
    const isGroundContact =
      (state === 'RUN' || state === 'NITRO') &&
      ankleY > 11.8 &&
      Math.cos(legPhase) > 0.4;
    if (isGroundContact) {
      ctx.fillStyle = state === 'NITRO' ? '#22C55E' : '#FACC15';
      ctx.fillRect(-6, 3, 3, 2);
      ctx.fillRect(-9, 1, 2, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-7, 3, 2, 2);
    }
    ctx.restore();
  };

  drawLeg(phaseRad + Math.PI, true);

  // Rotate torso & upper body forward
  ctx.save();
  ctx.rotate(torsoLeanRad);

  if (equippedCollectibleId === 'solana_jetpack') {
    pxRect(ctx, -10, -14, 6, 11, '#9333EA', true);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(-9, -12, 3, 4);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-9, -3, 4, 3);
  }

  const drawArm = (armPhase: number, isBack: boolean) => {
    const swing =
      state === 'IDLE'
        ? Math.sin(armPhase) * 0.14
        : state === 'WIN'
        ? -2.3 + Math.sin(armPhase * 2) * 0.25
        : Math.sin(armPhase) * 0.88;
    const shX = isBack ? 3 : -1;
    const shY = -12;
    const upperLen = 6.5;
    const foreLen = 6;
    const elbowX = shX + Math.sin(swing) * upperLen;
    const elbowY = shY + Math.cos(swing) * upperLen;
    const handX = elbowX + Math.sin(swing + 0.55) * foreLen;
    const handY = elbowY + Math.cos(swing + 0.55) * foreLen;

    const armColor = isBack ? skin.skinDark : skin.skin;
    drawPixelSegment(ctx, shX, shY, elbowX, elbowY, 3, armColor);
    drawPixelSegment(ctx, elbowX, elbowY, handX, handY, 3, armColor);

    pxRect(ctx, handX - 2, handY - 2, 4, 3, skin.wristband, true);

    if (equippedCollectibleId === 'diamond_hands_gloves') {
      pxRect(ctx, handX - 2, handY - 2, 4, 4, '#38BDF8', true);
    }
  };

  drawArm(phaseRad, true);

  // 3. TORSO WITH 16-BIT JACKET & 2px OUTLINE
  pxRect(ctx, -6, -14, 13, 15, skin.jacketPrimary, true);
  ctx.fillStyle = skin.jacketTrim;
  ctx.fillRect(-2, -14, 4, 15);
  ctx.fillRect(-6, -14, 13, 3);
  ctx.fillStyle = skin.belly;
  ctx.fillRect(1, -11, 2, 10);

  if (skin.hasElectricStripes) {
    ctx.fillStyle = '#BEF264';
    ctx.fillRect(-5, -10, 3, 2);
    ctx.fillRect(-5, -5, 3, 2);
  }

  if (equippedCollectibleId === 'neon_cyber_scarf') {
    pxRect(ctx, -7, -15, 14, 3, '#22D3EE', true);
    pxRect(ctx, -13, -14, 7, 3, '#22D3EE', true);
  }

  // 4. REAL GECKO HEAD SILHOUETTE (bulging top eyes, elongated snout, nostrils & smile)
  ctx.save();
  ctx.translate(1, -19);
  ctx.rotate(-torsoLeanRad * 0.35);

  // Cranium + Elongated Snout (2px outline)
  pxRect(ctx, -8, -6, 15, 11, skin.skin, true);
  pxRect(ctx, 5, -3, 10, 8, skin.skin, true);
  // Seamless inner fill connecting cranium and snout
  ctx.fillStyle = skin.skin;
  ctx.fillRect(-7, -5, 14, 9);
  ctx.fillRect(5, -2, 9, 6);

  // Lighter lower jaw / chin
  ctx.fillStyle = skin.belly;
  ctx.fillRect(-4, 2, 18, 3);

  // Sideways Gecko Smile & Nostrils
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(3, 2, 10, 1); // mouth line
  ctx.fillRect(2, 1, 2, 1);  // smile corner
  ctx.fillRect(11, -2, 2, 2); // front nostril
  ctx.fillRect(8, -2, 1, 1);  // rear nostril

  // Characteristic PFP spots on cheek/crown
  ctx.fillStyle = skin.spots;
  ctx.fillRect(-6, -4, 3, 2);
  ctx.fillRect(-2, -5, 3, 2);
  ctx.fillRect(-5, 0, 2, 2);

  // Bulging Gecko Eyes positioned on top of head
  pxRect(ctx, -1, -8, 6, 5, skin.skin, true);
  pxRect(ctx, 6, -8, 5, 5, skin.skin, true);

  if (isBlinking) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(0, -6, 4, 2);
    ctx.fillRect(7, -6, 3, 2);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, -7, 4, 4);
    ctx.fillRect(7, -7, 3, 4);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(2, -6, 2, 3);
    ctx.fillRect(8, -6, 2, 3);
  }

  // Pit Viper Neon Visor / Shades (or Golden Pit Vipers)
  if (equippedCollectibleId === 'golden_pit_vipers') {
    ctx.save();
    if (neonShadowBlur > 0) {
      ctx.shadowBlur = neonShadowBlur;
      ctx.shadowColor = '#FACC15';
    }
    pxRect(ctx, -1, -7, 13, 4, '#FACC15', true);
    ctx.restore();
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(0, -6, 4, 2);
    ctx.fillRect(7, -6, 4, 2);
  } else {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-1, -7, 13, 5);
    ctx.save();
    if (neonShadowBlur > 0) {
      ctx.shadowBlur = neonShadowBlur;
      ctx.shadowColor = skin.visorFrame;
    }
    ctx.fillStyle = skin.visorFrame;
    ctx.fillRect(0, -6, 11, 1);
    ctx.fillRect(0, -6, 1, 3);
    ctx.fillRect(5, -6, 1, 2);
    ctx.fillRect(10, -6, 1, 3);
    ctx.fillStyle = skin.visorLens;
    ctx.fillRect(1, -5, 4, 2);
    ctx.fillRect(6, -5, 4, 2);
    ctx.restore();
  }

  // 5. HEADGEAR SLOT (above bulging eyes)
  if (equippedCollectibleId === 'la_familia_fedora') {
    // Official La Familia Fedora (@LaFamilia_so) — crisp white fedora with dark ribbon & 2px outline
    pxRect(ctx, -11, -11, 23, 2, '#E2E8F0', true);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-11, -9, 23, 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, -11, 21, 1);
    pxRect(ctx, -6, -17, 13, 6, '#E2E8F0', true);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5, -17, 10, 2);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-2, -17, 5, 1);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-6, -13, 13, 2);
  } else if (equippedCollectibleId === 'coingecko_crown') {
    pxRect(ctx, -5, -15, 12, 5, '#FACC15', true);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(-3, -15, 2, 2);
    ctx.fillRect(2, -15, 2, 2);
  } else if (skin.headgear === 'fedora') {
    pxRect(ctx, -10, -11, 21, 2, skin.headgearColor ?? '#FDE68A', true);
    pxRect(ctx, -6, -16, 12, 5, skin.headgearColor ?? '#FDE68A', true);
    ctx.fillStyle = skin.headgearAccent ?? '#EC4899';
    ctx.fillRect(-6, -13, 12, 2);
  } else if (skin.headgear === 'urban_cap') {
    pxRect(ctx, -8, -14, 15, 5, skin.headgearColor ?? '#2DD4BF', true);
    ctx.fillStyle = skin.headgearAccent ?? '#A855F7';
    ctx.fillRect(-11, -11, 8, 2); // backwards cap brim / trim
    ctx.fillRect(-5, -14, 9, 2);
  }

  ctx.restore(); // end head

  // Front arm in front of torso
  drawArm(phaseRad + Math.PI, false);

  ctx.restore(); // end torso

  // Front leg in front of torso
  drawLeg(phaseRad, false);

  ctx.restore(); // end hip pivot
  ctx.restore(); // end root
}
