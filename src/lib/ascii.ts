// Shared by the ASCII planet renderers (browser only): brand skins from CoinGecko logos and small helpers.

export type RGB = [number, number, number];
export interface Skin {
  base: RGB; // brand color, from the logo background
  S: number; // logo texture size
  mask: Float32Array; // how much each texel is logo (0..1)
  col: Uint8ClampedArray; // logo color per texel
}

export const RAMP = " .,:;-=+*#%@";
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

export function hsl(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** Keep the brand color readable on a dark page: lift near-black, tame near-white. */
function lift([r, g, b]: RGB): RGB {
  const max = Math.max(r, g, b);
  if (max < 95) return [r + 95 - max, g + 95 - max, b + 105 - max];
  if (Math.min(r, g, b) > 215) return [r * 0.78, g * 0.78, b * 0.82];
  return [r, g, b];
}

const skins = new Map<string, Promise<Skin | null>>();

export function loadSkin(url: string): Promise<Skin | null> {
  let p = skins.get(url);
  if (p) return p;
  p = new Promise((done) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const N = 128;
        const c = document.createElement("canvas");
        c.width = c.height = N;
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, N, N);
        const d = g.getImageData(0, 0, N, N).data;
        const at = (x: number, y: number) => (Math.round(y * (N - 1)) * N + Math.round(x * (N - 1))) * 4;
        // xStock logos: a flat brand-colored square, the company logo in the middle, dark marks at the edge midpoints.
        const corners = [
          [0.06, 0.06],
          [0.94, 0.06],
          [0.06, 0.94],
          [0.94, 0.94],
        ]
          .map(([x, y]) => at(x, y))
          .filter((i) => d[i + 3] > 200);
        const bg: RGB | null = corners.length
          ? ([0, 1, 2].map((k) => corners.reduce((s, i) => s + d[i + k], 0) / corners.length) as RGB)
          : null;
        const S = 128;
        const lo = 0.15;
        const span = 0.7;
        const mask = new Float32Array(S * S);
        const col = new Uint8ClampedArray(S * S * 3);
        let logoR = 0;
        let logoG = 0;
        let logoB = 0;
        let n = 0;
        for (let y = 0; y < S; y++)
          for (let x = 0; x < S; x++) {
            const i = at(lo + (span * x) / (S - 1), lo + (span * y) / (S - 1));
            const a = d[i + 3] / 255;
            const m = bg
              ? clamp((Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]) / 255 - 0.16) / 0.3) * a
              : a;
            const j = y * S + x;
            mask[j] = m;
            col[j * 3] = d[i];
            col[j * 3 + 1] = d[i + 1];
            col[j * 3 + 2] = d[i + 2];
            if (!bg && a > 0.5) {
              logoR += d[i];
              logoG += d[i + 1];
              logoB += d[i + 2];
              n++;
            }
          }
        const base = bg ?? (n ? ([logoR / n, logoG / n, logoB / n] as RGB) : ([120, 120, 150] as RGB));
        done({ base: lift(base), S, mask, col });
      } catch {
        done(null);
      }
    };
    img.onerror = () => done(null);
    img.src = `/api/logo?u=${encodeURIComponent(url)}`;
  });
  skins.set(url, p);
  return p;
}

export function rng(seed: number) {
  let s = seed || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
