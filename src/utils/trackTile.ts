/** Overlap the last 64 columns with the first 64, keeping all artwork upright.
 * The join then goes from source column 63 to 64, just like the original PNG.
 */
export function createTrackTile(image: HTMLImageElement, worldWidth: number) {
  const overlap = 64;
  const tile = document.createElement('canvas');
  tile.width = image.naturalWidth - overlap;
  tile.height = image.naturalHeight;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, -overlap, 0);
  for (let x = 0; x < overlap; x++) {
    const t = x / (overlap - 1);
    ctx.globalAlpha = t * t * (3 - 2 * t);
    ctx.drawImage(image, x, 0, 1, tile.height, tile.width - overlap + x, 0, 1, tile.height);
  }
  ctx.globalAlpha = 1;

  // Scale from the untrimmed art so feathering never changes lane heights.
  const scale = worldWidth / image.naturalWidth;
  return { tile, period: Math.round(tile.width * scale), height: tile.height * scale };
}
