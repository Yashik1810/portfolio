import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export function paint(width, height, draw, { color = false, repeat = true } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new CanvasTexture(canvas);
  if (color) texture.colorSpace = SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** A soft round spot. */
export const glow = paint(128, 128, (ctx) => {
  const fill = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  fill.addColorStop(0, "#fff");
  fill.addColorStop(0.25, "#777");
  fill.addColorStop(0.6, "#1c1c1c");
  fill.addColorStop(1, "#000");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 128, 128);
}, { repeat: false });
