"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { RAMP, clamp, hsl, loadSkin, type RGB, type Skin } from "@/lib/ascii";
/** Clamp a channel to 0–255 and round it down to a multiple of 8, so similar colors share a draw batch. */
const q8 = (v: number) => Math.max(0, Math.min(255, v | 0)) & 0xf8;

export interface Body {
  id: string;
  symbol: string;
  image: string | null;
  share: number; // 0..1 of the portfolio
  change24h: number | null;
}

export interface SolarHandle {
  canvas: () => HTMLCanvasElement | null;
}

/**
 * A wallet's xStocks as an ASCII solar system: the sun is the whole portfolio, every holding is a planet
 * in its brand colors. Bigger holding, bigger planet; inner orbits are the biggest ones. Drag to tilt and turn.
 */
export const SolarSystem = forwardRef<SolarHandle, { bodies: Body[]; className?: string }>(function SolarSystem(
  { bodies, className = "" },
  handle,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  useImperativeHandle(handle, () => ({ canvas: () => ref.current }));

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const FONT = 7;
    const skins: (Skin | null)[] = bodies.map(() => null);
    let alive = true;
    bodies.forEach((b, i) => b.image && loadSkin(b.image).then((s) => alive && (skins[i] = s)));

    const st = { turn: 0, tilt: 0.5, vturn: 0, drag: null as null | { x: number; y: number } };
    let W = 0;
    let H = 0;
    let cw = 0;
    let ch = 0;
    let cols = 0;
    let rows = 0;
    let zbuf = new Float32Array(0);
    let chars: string[] = [];
    let colors: string[] = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `600 ${FONT}px ui-monospace, "Geist Mono", Consolas, monospace`;
      cw = ctx.measureText("M").width;
      ch = FONT * 1.12;
      cols = Math.ceil(W / cw);
      rows = Math.ceil(H / ch);
      zbuf = new Float32Array(cols * rows);
      chars = new Array(cols * rows);
      colors = new Array(cols * rows);
    };
    resize();

    const n = bodies.length;
    const orbits = bodies.map((b, i) => ({
      dist: 0.2 + (0.78 * (i + 1)) / (n + 0.5),
      rad: 0.05 + 0.17 * Math.sqrt(b.share),
      phase: i * 2.4,
    }));
    const sunGlow: RGB = [255, 196, 92];

    const put = (c: number, r: number, z: number, glyph: string, color: string) => {
      if (c < 0 || r < 0 || c >= cols || r >= rows) return;
      const k = r * cols + c;
      if (z <= zbuf[k]) return;
      zbuf[k] = z;
      chars[k] = glyph;
      colors[k] = color;
    };

    /** Paint a shaded sphere at screen (sx, sy), radius pr pixels, depth z. */
    const sphere = (sx: number, sy: number, pr: number, z: number, L: number[], tex: (nx: number, ny: number, nz: number) => [RGB, number]) => {
      const r = Math.max(pr, cw * 0.7);
      for (let row = Math.floor((sy - r) / ch); row <= Math.ceil((sy + r) / ch); row++)
        for (let c = Math.floor((sx - r) / cw); c <= Math.ceil((sx + r) / cw); c++) {
          const nx = ((c + 0.5) * cw - sx) / r;
          const ny = -((row + 0.5) * ch - sy) / r;
          const e = nx * nx + ny * ny;
          if (e > 1) continue;
          const nz = Math.sqrt(1 - e);
          const [rgb, dens] = tex(nx, ny, nz);
          const light = L.length ? 0.38 + 0.62 * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) : 1;
          const k = Math.max(1, Math.round(clamp(dens * light) * (RAMP.length - 1)));
          const lum = 0.25 + 0.95 * light;
          put(c, row, z + nz * 0.001, RAMP[k], `rgb(${q8(rgb[0] * lum)},${q8(rgb[1] * lum)},${q8(rgb[2] * lum)})`);
        }
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      zbuf.fill(-1e9);
      chars.fill("");
      const cx = W / 2;
      const cy = H / 2;
      const scale = Math.min(W * 0.47, H * 0.47 / Math.max(0.35, Math.sin(st.tilt) + 0.15));
      const sinT = Math.sin(st.tilt);
      const cosT = Math.cos(st.tilt);
      const project = (x: number, z: number): [number, number, number] => [cx + x * scale, cy + z * sinT * scale, z * cosT];

      // orbit paths
      orbits.forEach((o) => {
        const steps = Math.round(o.dist * 140);
        for (let s = 0; s < steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          const [px, py, pz] = project(Math.cos(a) * o.dist, Math.sin(a) * o.dist);
          put(Math.floor(px / cw), Math.floor(py / ch), pz - 5, "·", "rgba(150,160,210,0.35)");
        }
      });

      // sun = the whole portfolio
      const sunR = scale * 0.11;
      sphere(cx, cy, sunR, 0, [], (nx, ny, nz) => {
        const f = 0.5 + 0.5 * Math.sin(nx * 9 + t * 1.5) * Math.sin(ny * 7 - t);
        return [[255, 170 + 60 * f, 60 + 40 * f], 0.55 + 0.45 * nz];
      });
      for (let row = Math.floor((cy - sunR * 1.5) / ch); row <= Math.ceil((cy + sunR * 1.5) / ch); row++)
        for (let c = Math.floor((cx - sunR * 1.5) / cw); c <= Math.ceil((cx + sunR * 1.5) / cw); c++) {
          const d = Math.hypot((c + 0.5) * cw - cx, (row + 0.5) * ch - cy) / sunR;
          if (d > 1 && d < 1.45) put(c, row, -0.5, d < 1.2 ? ":" : ".", `rgba(${sunGlow.join(",")},${(1.45 - d) * 1.6})`);
        }

      // planets
      const labels: { x: number; y: number; text: string; color: string; z: number }[] = [];
      bodies.forEach((b, i) => {
        const o = orbits[i];
        const a = o.phase + st.turn + t * (0.35 / Math.pow(o.dist + 0.2, 1.5)) * 0.25;
        const [px, py, pz] = project(Math.cos(a) * o.dist, Math.sin(a) * o.dist);
        const pr = o.rad * scale;
        const skin = skins[i];
        const base: RGB = skin?.base ?? hsl(220, 0.4, 0.6);
        // lit by the sun
        const lx = cx - px;
        const ly = -(cy - py);
        const lz = -pz * scale;
        const lm = Math.hypot(lx, ly, lz) || 1;
        const fx = lx / lm;
        const fy = ly / lm;
        const fz = lz / lm + 0.9; // plus a soft fill light from the viewer
        const fm = Math.hypot(fx, fy, fz) || 1;
        const L = [fx / fm, fy / fm, fz / fm];
        const spin = t * 0.5 + i;
        sphere(px, py, pr, pz, L, (nx, ny, nz) => {
          const lat = Math.asin(ny);
          const lon = Math.atan2(nx, nz) + spin;
          const band = 0.5 + 0.5 * Math.sin(lat * 6 + Math.sin(lon * 2 + i));
          let col: RGB = [base[0] * (0.75 + 0.35 * band), base[1] * (0.75 + 0.35 * band), base[2] * (0.75 + 0.35 * band)];
          let dens = 0.78 + 0.22 * band;
          if (skin && pr > cw * 2.5) {
            let dl = ((lon % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
            if (dl > Math.PI / 2) dl -= Math.PI;
            if (dl < -Math.PI / 2) dl += Math.PI;
            if (Math.abs(dl) < 0.95 && Math.abs(lat) < 0.9) {
              const u = Math.floor(((dl / 0.95 + 1) / 2) * (skin.S - 1));
              const v = Math.floor(((1 - lat / 0.9) / 2) * (skin.S - 1));
              const j = v * skin.S + u;
              const m = skin.mask[j];
              if (m > 0) {
                col = [col[0] + (skin.col[j * 3] - col[0]) * m, col[1] + (skin.col[j * 3 + 1] - col[1]) * m, col[2] + (skin.col[j * 3 + 2] - col[2]) * m];
                dens += (1.15 - dens) * m;
              }
            }
          }
          return [col, dens];
        });
        const up = (b.change24h ?? 0) >= 0;
        labels.push({
          x: px + pr + 6,
          y: py - 6,
          text: `${b.symbol} ${(b.share * 100).toFixed(b.share < 0.1 ? 1 : 0)}%`,
          color: up ? "rgba(110,231,183,0.95)" : "rgba(253,164,175,0.95)",
          z: pz,
        });
      });

      ctx.textBaseline = "top";
      ctx.font = `600 ${FONT}px ui-monospace, "Geist Mono", Consolas, monospace`;
      const groups = new Map<string, number[]>();
      for (let k = 0; k < chars.length; k++) {
        if (!chars[k]) continue;
        let g = groups.get(colors[k]);
        if (!g) groups.set(colors[k], (g = []));
        g.push(k);
      }
      for (const [color, g] of groups) {
        ctx.fillStyle = color;
        for (const k of g) ctx.fillText(chars[k], (k % cols) * cw, Math.floor(k / cols) * ch);
      }
      ctx.font = `600 11px ui-monospace, "Geist Mono", Consolas, monospace`;
      for (const l of labels) {
        ctx.fillStyle = "rgba(5,7,15,0.7)";
        const w = ctx.measureText(l.text).width;
        ctx.fillRect(l.x - 3, l.y - 2, w + 6, 15);
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, l.x, l.y);
      }
    };

    let raf = 0;
    let last = performance.now();
    let t = 0;
    let visible = true;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce) t += dt;
      if (!st.drag) {
        st.turn += st.vturn;
        st.vturn *= 0.94;
      }
      draw(t);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(cv);
    document.addEventListener("visibilitychange", start);
    draw(0);
    const repaint = setInterval(() => !raf && draw(t), 400);

    const down = (e: PointerEvent) => {
      st.drag = { x: e.clientX, y: e.clientY };
      cv.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!st.drag) return;
      const dx = e.clientX - st.drag.x;
      const dy = e.clientY - st.drag.y;
      st.drag = { x: e.clientX, y: e.clientY };
      st.turn += dx * 0.006;
      st.vturn = dx * 0.003;
      st.tilt = clamp(st.tilt + dy * 0.004, 0.12, 1.35);
      start();
    };
    const up = (e: PointerEvent) => {
      if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId);
      st.drag = null;
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    const ro = new ResizeObserver(() => {
      resize();
      draw(t);
    });
    ro.observe(cv);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearInterval(repaint);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", start);
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
    };
  }, [bodies]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Your xStocks as a solar system"
      className={`block w-full cursor-grab touch-none select-none active:cursor-grabbing ${className}`}
    />
  );
});
