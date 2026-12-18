export type RGB = [number, number, number];
export type Img = { w: number; h: number; px: Uint8Array };
export type Mask = { w: number; h: number; a: Float32Array };
export type Sprite = { w: number; h: number; rgba: Float32Array };
export type Cam = { z: number; x: number; y: number; r?: number };
type Affine = [number, number, number, number, number, number];

export class Canvas {
  readonly c: Float32Array;
  constructor(readonly w: number, readonly h: number) {
    this.c = new Float32Array(w * h * 3);
  }

  fill([r, g, b]: RGB) {
    const c = this.c;
    for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = g; c[i + 2] = b; }
  }

  mix(other: Canvas, t: number) {
    const a = this.c, b = other.c;
    for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * t;
  }

  toward([r, g, b]: RGB, t: number) {
    if (t <= 0) return;
    const c = this.c;
    for (let i = 0; i < c.length; i += 3) {
      c[i] += (r - c[i]) * t; c[i + 1] += (g - c[i + 1]) * t; c[i + 2] += (b - c[i + 2]) * t;
    }
  }

  invert(t: number) {
    const c = this.c;
    for (let i = 0; i < c.length; i += 3) {
      const l = 1 - (c[i] * 0.3 + c[i + 1] * 0.55 + c[i + 2] * 0.15);
      c[i] += (l * 1.05 - c[i]) * t; c[i + 1] += (l * 0.98 - c[i + 1]) * t; c[i + 2] += (l * 1.1 - c[i + 2]) * t;
    }
  }

  multiply(m: Float32Array) {
    const c = this.c;
    for (let p = 0, i = 0; p < m.length; p++, i += 3) { c[i] *= m[p]; c[i + 1] *= m[p]; c[i + 2] *= m[p]; }
  }

  fringe(px: number) {
    const shift = Math.round(px);
    if (shift < 1) return;
    const { w, h, c } = this;
    const src = c.slice();
    const cx = w / 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.round(shift * (x - cx) / cx);
        const xr = Math.min(w - 1, Math.max(0, x - d)), xb = Math.min(w - 1, Math.max(0, x + d));
        const i = (y * w + x) * 3;
        c[i] = src[(y * w + xr) * 3];
        c[i + 2] = src[(y * w + xb) * 3 + 2];
      }
    }
  }

  bytes(out: Uint8Array) {
    const c = this.c;
    for (let i = 0; i < c.length; i++) {
      const v = c[i] * 255 + 0.5;
      out[i] = v <= 0 ? 0 : v >= 255 ? 255 : v;
    }
    return out;
  }
}

export function affine(cam: Cam, iw: number, ih: number, w: number, h: number, shift: [number, number] = [0, 0]) {
  const th = (cam.r ?? 0) * Math.PI / 180;
  let s = 1 / (Math.max(w / iw, h / ih) * cam.z);
  const ac = Math.abs(Math.cos(th)), as = Math.abs(Math.sin(th));
  const room = Math.max(1, s * (ac * w + as * h) / iw, s * (as * w + ac * h) / ih);
  s /= room;
  const hx = s * (ac * w + as * h) / 2, hy = s * (as * w + ac * h) / 2;
  const cx = Math.min(iw - hx, Math.max(hx, cam.x * iw)) + shift[0] * s;
  const cy = Math.min(ih - hy, Math.max(hy, cam.y * ih)) + shift[1] * s;
  const cs = Math.cos(th) * s, sn = Math.sin(th) * s;
  return { m: [cs, -sn, cx - cs * w / 2 + sn * h / 2, sn, cs, cy - sn * w / 2 - cs * h / 2] as Affine, s };
}

export function blit(dst: Canvas, img: Img, m: Affine, o: { alpha?: number; blur?: [number, number]; band?: number } = {}) {
  const { w: W, h: H, c } = dst;
  const { w: iw, h: ih, px } = img;
  const [a, b, e, d, f, g] = m;
  const alpha = o.alpha ?? 1;
  const [bx, by] = o.blur ?? [0, 0];
  const taps = Math.min(24, Math.max(1, Math.ceil(Math.hypot(bx, by) / 2)));
  const band = o.band;
  const maxX = iw - 1.001, maxY = ih - 1.001;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let r = 0, gg = 0, bb = 0, cover = 0;
      for (let k = 0; k < taps; k++) {
        const j = taps > 1 ? k / (taps - 1) - 0.5 : 0;
        let sx = a * x + b * y + e + bx * j;
        let sy = d * x + f * y + g + by * j;
        if (band !== undefined) {
          if (sy < -band || sy > ih - 1 + band) continue;
          cover++;
          if (sy < 0 || sy > ih - 1) { r += 255; gg += 255; bb += 255; continue; }
        } else cover++;
        sx = sx < 0 ? 0 : sx > maxX ? maxX : sx;
        sy = sy < 0 ? 0 : sy > maxY ? maxY : sy;
        const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0;
        const i00 = (y0 * iw + x0) * 3, i10 = i00 + 3, i01 = i00 + iw * 3, i11 = i01 + 3;
        const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
        r += px[i00] * w00 + px[i10] * w10 + px[i01] * w01 + px[i11] * w11;
        gg += px[i00 + 1] * w00 + px[i10 + 1] * w10 + px[i01 + 1] * w01 + px[i11 + 1] * w11;
        bb += px[i00 + 2] * w00 + px[i10 + 2] * w10 + px[i01 + 2] * w01 + px[i11 + 2] * w11;
      }
      if (!cover) continue;
      const t = alpha * cover / taps;
      const i = (y * W + x) * 3;
      const n = 1 / (cover * 255);
      c[i] += (r * n - c[i]) * t; c[i + 1] += (gg * n - c[i + 1]) * t; c[i + 2] += (bb * n - c[i + 2]) * t;
    }
  }
}

export function hash(n: number) {
  let x = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

function plot(dst: Canvas, x: number, y: number, [r, g, b]: RGB, a: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const { w, h, c } = dst;
  for (const [dx, dy, wt] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]] as const) {
    const px = xi + dx, py = yi + dy;
    if (px < 0 || py < 0 || px >= w || py >= h) continue;
    const i = (py * w + px) * 3, k = a * wt;
    c[i] += r * k; c[i + 1] += g * k; c[i + 2] += b * k;
  }
}

export function streak(dst: Canvas, x0: number, y0: number, x1: number, y1: number, rgb: RGB, a: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    plot(dst, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, rgb, a * Math.sin(Math.PI * Math.min(1, t * 1.15)));
  }
}

export function dot(dst: Canvas, x: number, y: number, radius: number, rgb: RGB, a: number) {
  const r = Math.ceil(radius + 1);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy) / radius;
      if (d < 1.6) plot(dst, x + dx, y + dy, rgb, a * Math.max(0, 1 - d * d / 2.56) ** 2);
    }
  }
}

export function radialLines(dst: Canvas, cx: number, cy: number, strength: number, seed: number, rgb: RGB = [1, 1, 1]) {
  if (strength <= 0) return;
  const { w, h, c } = dst;
  const R = Math.hypot(w, h) / 2, bins = 220;
  const active = new Float32Array(bins), width = new Float32Array(bins), start = new Float32Array(bins);
  for (let i = 0; i < bins; i++) {
    active[i] = hash(i * 7 + seed * 131) < 0.42 ? 0.55 + 0.45 * hash(i + seed * 17) : 0;
    width[i] = 0.12 + 0.55 * hash(i * 3 + seed * 29);
    start[i] = R * (0.3 + 0.35 * hash(i * 11 + seed * 37));
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = y - cy;
      const a = (Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * bins;
      const i = Math.min(bins - 1, a | 0);
      if (!active[i]) continue;
      const line = 1 - Math.abs(a - i - 0.5) * 2 / width[i];
      if (line <= 0) continue;
      const r = Math.hypot(dx, dy);
      const fade = Math.min(1, Math.max(0, (r - start[i]) / (0.25 * R)));
      const t = strength * active[i] * Math.min(1, line * 2) * fade;
      if (t <= 0) continue;
      const p = (y * w + x) * 3;
      c[p] += (rgb[0] - c[p]) * t; c[p + 1] += (rgb[1] - c[p + 1]) * t; c[p + 2] += (rgb[2] - c[p + 2]) * t;
    }
  }
}

export function sideLines(dst: Canvas, strength: number, seed: number, rgb: RGB, dir: number) {
  if (strength <= 0) return;
  const { w, h, c } = dst;
  const rowH = Math.max(2, Math.round(h / 180));
  for (let row = 0; row * rowH < h; row++) {
    if (hash(row * 13 + seed * 7) > 0.33) continue;
    const len = w * (0.25 + 0.6 * hash(row * 5 + seed * 3));
    const x0 = (hash(row * 17 + seed * 11) * 1.4 - 0.2) * w;
    const k = strength * (0.4 + 0.6 * hash(row + seed));
    for (let y = row * rowH; y < Math.min(h, row * rowH + rowH - 1); y++) {
      for (let x = Math.max(0, x0 | 0); x < Math.min(w, x0 + len); x++) {
        const u = (x - x0) / len;
        const t = k * (dir > 0 ? u : 1 - u) * Math.min(1, (1 - Math.abs(u * 2 - 1)) * 3);
        const p = (y * w + x) * 3;
        c[p] += (rgb[0] - c[p]) * t; c[p + 1] += (rgb[1] - c[p + 1]) * t; c[p + 2] += (rgb[2] - c[p + 2]) * t;
      }
    }
  }
}

export function glow(dst: Canvas, blobs: { x: number; y: number; r: number; rgb: RGB; a: number }[]) {
  const { w, h, c } = dst;
  const live = blobs.filter(b => b.a > 0.002);
  if (!live.length) return;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 3;
      for (const b of live) {
        const d2 = ((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r);
        const k = b.a / ((1 + d2) * (1 + d2));
        c[p] += b.rgb[0] * k; c[p + 1] += b.rgb[1] * k; c[p + 2] += b.rgb[2] * k;
      }
    }
  }
}

export function vignette(w: number, h: number, strength: number, round: boolean) {
  const m = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2);
      const r = round ? Math.hypot(dx, dy) : Math.hypot(dx * 0.85, dy * 0.95);
      let v = 1 - strength * Math.max(0, r - 0.45) ** 2;
      if (round) v *= Math.min(1, Math.max(0, (1 - r) * w / 2 + 0.5));
      m[y * w + x] = Math.max(0, v);
    }
  }
  return m;
}

export function dilate(src: Mask, r: number): Mask {
  const { w, h, a } = src;
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let m = 0;
      for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, a[y * w + k]);
      tmp[y * w + x] = m;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let m = 0;
      for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, tmp[k * w + x]);
      out[y * w + x] = m;
    }
  }
  return { w, h, a: out };
}

export function blur(src: Mask, r: number): Mask {
  const { w, h } = src;
  let a = src.a;
  for (let pass = 0; pass < 3; pass++) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let s = 0;
      for (let x = -r; x < w + r; x++) {
        if (x + r < w && x + r >= 0) s += a[y * w + x + r];
        if (x - r - 1 >= 0 && x - r - 1 < w) s -= a[y * w + x - r - 1];
        if (x >= 0 && x < w) tmp[y * w + x] = s / (2 * r + 1);
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y < h + r; y++) {
        if (y + r < h && y + r >= 0) s += tmp[(y + r) * w + x];
        if (y - r - 1 >= 0 && y - r - 1 < h) s -= tmp[(y - r - 1) * w + x];
        if (y >= 0 && y < h) out[y * w + x] = s / (2 * r + 1);
      }
    }
    a = out;
  }
  return { w, h, a };
}

export function sprite(w: number, h: number): Sprite {
  return { w, h, rgba: new Float32Array(w * h * 4) };
}

export function paintMask(dst: Sprite, mask: Mask, ox: number, oy: number, color: (x: number, y: number) => RGB, alpha = 1) {
  for (let y = 0; y < mask.h; y++) {
    const ty = y + oy;
    if (ty < 0 || ty >= dst.h) continue;
    for (let x = 0; x < mask.w; x++) {
      const tx = x + ox;
      const a = mask.a[y * mask.w + x] * alpha;
      if (a <= 0 || tx < 0 || tx >= dst.w) continue;
      const [r, g, b] = color(x / mask.w, y / mask.h);
      const i = (ty * dst.w + tx) * 4;
      const keep = 1 - a;
      dst.rgba[i] = dst.rgba[i] * keep + r * a;
      dst.rgba[i + 1] = dst.rgba[i + 1] * keep + g * a;
      dst.rgba[i + 2] = dst.rgba[i + 2] * keep + b * a;
      dst.rgba[i + 3] = dst.rgba[i + 3] * keep + a;
    }
  }
}

export function stamp(dst: Canvas, s: Sprite, cx: number, cy: number, scale: number, alpha: number, shine?: (x: number, y: number) => number) {
  if (alpha <= 0) return;
  const hw = s.w * scale / 2, hh = s.h * scale / 2;
  const x0 = Math.max(0, Math.floor(cx - hw)), x1 = Math.min(dst.w - 1, Math.ceil(cx + hw));
  const y0 = Math.max(0, Math.floor(cy - hh)), y1 = Math.min(dst.h - 1, Math.ceil(cy + hh));
  const c = dst.c, p = s.rgba;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const sx = (x - cx) / scale + s.w / 2 - 0.5, sy = (y - cy) / scale + s.h / 2 - 0.5;
      if (sx < 0 || sy < 0 || sx >= s.w - 1 || sy >= s.h - 1) continue;
      const xi = sx | 0, yi = sy | 0, fx = sx - xi, fy = sy - yi;
      const i00 = (yi * s.w + xi) * 4, i10 = i00 + 4, i01 = i00 + s.w * 4, i11 = i01 + 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const a = (p[i00 + 3] * w00 + p[i10 + 3] * w10 + p[i01 + 3] * w01 + p[i11 + 3] * w11) * alpha;
      if (a <= 0.001) continue;
      const lift = shine ? shine(sx / s.w, sy / s.h) : 0;
      const o = (y * dst.w + x) * 3;
      for (let ch = 0; ch < 3; ch++) {
        const v = (p[i00 + ch] * w00 + p[i10 + ch] * w10 + p[i01 + ch] * w01 + p[i11 + ch] * w11) * alpha;
        c[o + ch] = c[o + ch] * (1 - a) + v + lift * a;
      }
    }
  }
}
