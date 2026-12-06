import type { Gecko } from '../types/game';

/**
 * Renders a 16-bit pixel-art Gecko facing right on an HTML5 Canvas.
 * Includes Pit Viper neon sunglasses with visible eyes above the frames.
 */
export function drawPixelGecko(
  ctx: CanvasRenderingContext2D,
  gecko: Gecko,
  x: number,
  y: number,
  scale: number,
  animFrame: number,
  isNitro: boolean
) {
  const p = gecko.palette;
  const s = scale; // pixel unit size (e.g. 3 or 4)
  const bob = Math.sin(animFrame * 0.35) * (s * 0.4);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  // Nitro flame behind tail
  if (isNitro) {
    ctx.fillStyle = animFrame % 2 === 0 ? '#22c55e' : '#a855f7';
    ctx.fillRect(-10 * s, 2 * s, 5 * s, 3 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-8 * s, 3 * s, 3 * s, 1.5 * s);
  }

  // Tail (wagging slightly)
  const tailWag = Math.sin(animFrame * 0.5) * s * 0.6;
  ctx.fillStyle = p.body;
  ctx.fillRect(-7 * s, 2 * s + tailWag, 5 * s, 2 * s);
  ctx.fillStyle = p.spots;
  ctx.fillRect(-6 * s, 2 * s + tailWag, 1.5 * s, 1.5 * s);

  // Back legs
  const legOffset = (animFrame % 4 < 2 ? 1 : -1) * s * 0.5;
  ctx.fillStyle = p.spots;
  ctx.fillRect(-2 * s + legOffset, 5 * s, 2 * s, 2 * s);
  ctx.fillRect(3 * s - legOffset, 5 * s, 2 * s, 2 * s);

  // Main Torso
  ctx.fillStyle = p.body;
  ctx.fillRect(-2 * s, 0, 8 * s, 5 * s);

  // Belly stripe
  ctx.fillStyle = p.belly;
  ctx.fillRect(-1 * s, 3.5 * s, 6 * s, 1.5 * s);

  // Cultural spots / pattern
  ctx.fillStyle = p.spots;
  ctx.fillRect(0, 0.5 * s, 1.5 * s, 1.5 * s);
  ctx.fillRect(3 * s, 1 * s, 1.5 * s, 1.5 * s);

  // Head
  ctx.fillStyle = p.body;
  ctx.fillRect(5 * s, -2 * s, 6 * s, 5.5 * s);

  // Snout / Smile
  ctx.fillStyle = p.belly;
  ctx.fillRect(9 * s, 1.5 * s, 2 * s, 2 * s);

  // Visible eyes ABOVE the Pit Viper lenses
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(6 * s, -3 * s, 2 * s, 1.5 * s);
  ctx.fillRect(8.5 * s, -3 * s, 2 * s, 1.5 * s);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(7 * s, -2.5 * s, 1 * s, 1 * s);
  ctx.fillRect(9.5 * s, -2.5 * s, 1 * s, 1 * s);

  // Pit Viper Neon Sunglasses (positioned just below the top of the eyes)
  ctx.fillStyle = p.visorFrame;
  ctx.fillRect(5.5 * s, -1.5 * s, 6 * s, 2.2 * s);
  ctx.fillStyle = p.visorLens;
  ctx.fillRect(6 * s, -1.1 * s, 5 * s, 1.4 * s);
  // Lens shine
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(6.5 * s, -1.0 * s, 1.2 * s, 0.5 * s);

  // Accent headband / crest for NFTs
  if (gecko.isNft) {
    ctx.fillStyle = p.accent;
    ctx.fillRect(5 * s, -2.3 * s, 1.5 * s, 1.2 * s);
  }

  ctx.restore();
}
