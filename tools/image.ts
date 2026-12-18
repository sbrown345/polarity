import sharp, { type Sharp } from "sharp";

// png packs a palette; alpha keeps 8-bit alpha, which the default packing cuts to 1 bit (ARGB1555).
export type Save = (id: string, image: Sharp, packing?: "jpg" | "png" | "alpha") => Promise<void>;

// The painter's flat key is exact #FF00FF, but the generator drifts in green.
export async function keyed(input: string | Buffer, opaque = false) {
  const {data, info} = await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  if (!opaque) {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i]! > 188 && data[i+1]! < 76 && data[i+2]! > 188) data[i+3] = 0;
    }
  }
  return {data, info};
}

export function opaqueBox(data: Buffer, width: number, height: number, area = {left: 0, top: 0, width, height}) {
  let left = Infinity, right = -1, top = Infinity, bottom = -1;
  for (let y = area.top; y < area.top + area.height; y++) {
    for (let x = area.left; x < area.left + area.width; x++) {
      if (data[(y * width + x) * 4 + 3]! < 12) continue;
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(y, top);
      bottom = Math.max(y, bottom);
    }
  }
  return right < 0 ? null : {left, top, width: right - left + 1, height: bottom - top + 1};
}
