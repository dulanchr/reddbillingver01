export type RGB = [number, number, number];

export const DEFAULT_BRAND_RGB: RGB = [104, 45, 92];

export function hexToRgb(hex: string): RGB {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return DEFAULT_BRAND_RGB;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbToHex = ([r, g, b]: RGB) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** Mix a colour towards white. amount 0 = unchanged, 1 = white. */
export const tint = ([r, g, b]: RGB, amount: number): RGB =>
  [r, g, b].map((v) => Math.round(v + (255 - v) * amount)) as RGB;

/** Relative luminance, 0 (black) to 1 (white). */
const luminance = ([r, g, b]: RGB) => {
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

/** White or near-black, whichever reads better on the colour. */
export const textOn = (c: RGB): RGB => (luminance(c) > 0.4 ? [35, 29, 40] : [255, 255, 255]);

/** Darken a light brand colour enough to be readable as text on white. */
export const readableOnWhite = (c: RGB): RGB => {
  let out = c;
  for (let i = 0; i < 10 && luminance(out) > 0.3; i++) out = out.map((v) => Math.round(v * 0.85)) as RGB;
  return out;
};
