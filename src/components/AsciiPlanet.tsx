"use client";

import { useEffect, useRef } from "react";
import type { Look } from "@/lib/look";
import { RAMP, clamp, hsl, loadSkin, rng, type RGB, type Skin } from "@/lib/ascii";
/** Clamp a channel to 0–255 and round it down to a multiple of 8, so similar colors share a draw batch. */
const q8 = (v: number) => Math.max(0, Math.min(255, v | 0)) & 0xf8;

/**
 * A planet drawn in ASCII characters on a canvas, in real 3D: every character cell casts a ray at a lit
 * sphere. The sphere wears the token's brand: its color and its logo come from the CoinGecko logo image.
 * Drag to spin it; on the big one, scroll to zoom.
 */

const GLYPHS = RAMP + "~=-.:";
const RAMP_INDEX: Record<string, number> = Object.fromEntries([...GLYPHS].map((c, i) => [c, i]));

interface Props {
  look: Look;
  image: string | null;
  /** "hero" is the big interactive planet; "mini" sits in a gallery card. */
  size?: "hero" | "mini";
  className?: string;
  label?: string;
}

export function AsciiPlanet({ look, image, size = "mini", className = "", label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const hero = size === "hero";
    const font = hero ? 7.5 : 4.6;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = rng(look.seed);

    let skin: Skin | null = null;
    const fallback: RGB = hsl(look.hue, 0.55, 0.5);
    const glow = hsl(look.hue, 0.85, 0.6); // today's move: red … yellow … green
    let alive = true;
    if (image) loadSkin(image).then((s) => alive && (skin = s));

    const st = {
      yaw: 0.25 - r() * 0.5,
      pitch: 0,
      vyaw: 0,
      zoom: 1,
      drag: null as null | { x: number; y: number; sx: number; sy: number; moved: boolean },
    };
    const tilt = 0.32;
    const spin = reduce ? 0 : 0.12 + look.spin * 0.45;

    let W = 0;
    let H = 0;
    let cw = 0;
    let chh = 0;
    let cols = 0;
    let rows = 0;
    let stars: { c: number; r: number; ch: string; p: number }[] = [];
    let depth = new Float32Array(0);
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${font}px ui-monospace, "Geist Mono", Consolas, monospace`;
      ctx.textBaseline = "top";
      cw = ctx.measureText("M").width;
      chh = font * 1.12;
      cols = Math.ceil(W / cw);
      rows = Math.ceil(H / chh);
      depth = new Float32Array(cols * rows);
      const sr = rng(look.seed + 11);
      stars = Array.from({ length: Math.round((cols * rows) / (hero ? 55 : 70)) }, () => ({
        c: Math.floor(sr() * cols),
        r: Math.floor(sr() * rows),
        ch: sr() < 0.82 ? "." : sr() < 0.6 ? "+" : "*",
        p: sr() * 6.28,
      }));
    };
    resize();

    const L = (() => {
      const v = [-0.4, 0.3, 0.87];
      const m = Math.hypot(v[0], v[1], v[2]);
      return v.map((x) => x / m);
    })();
    const moons = look.moons.map((m, i) => ({
      dist: 1.75 + i * 0.24,
      speed: 0.15 + m.speed * 0.5,
      phase: i * 1.9 + look.seed,
      rad: 0.05 + m.size * 0.5,
      incl: (i % 2 ? 1 : -1) * 0.06 * i,
    }));
    const r0 = 1.32;
    const r1 = 1.4 + look.ring * (size === "hero" ? 0.4 : 0.25);
    const ringCol: RGB = [245, 214, 138];

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      const ringed = look.ring > 0;
      const R = Math.min(W * (hero ? (W < 600 ? 0.34 : ringed ? 0.27 : 0.32) : ringed ? 0.3 : 0.4), H * (ringed ? 0.4 : 0.44)) * (0.72 + 0.28 * look.radius) * st.zoom;
      const cx = W * (hero && W > 700 ? 0.56 : 0.5);
      const cy = H / 2;
      const a = tilt + st.pitch;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const cyw = Math.cos(st.yaw);
      const syw = Math.sin(st.yaw);
      const base = skin?.base ?? fallback;

      // characters are queued by color and drawn in batches: far fewer canvas state changes
      const buckets = new Map<string, number[]>();
      const queue = (color: string, ch: string, x: number, y: number) => {
        let b = buckets.get(color);
        if (!b) buckets.set(color, (b = []));
        b.push(RAMP_INDEX[ch] ?? -1, x, y);
        if (RAMP_INDEX[ch] === undefined) extra.push([color, ch, x, y]);
      };
      const extra: [string, string, number, number][] = [];
      // stars
      for (const s of stars) {
        const tw = 0.25 + 0.2 * Math.sin(t * 1.3 + s.p);
        ctx.fillStyle = `rgba(200,210,255,${tw})`;
        ctx.fillText(s.ch, s.c * cw, s.r * chh);
      }

      for (let row = 0; row < rows; row++) {
        const y = -((row + 0.5) * chh - cy) / R;
        for (let c = 0; c < cols; c++) {
          const x = ((c + 0.5) * cw - cx) / R;
          const idx = row * cols + c;
          depth[idx] = -1e9;
          const d2 = x * x + y * y;
          let ch = "";
          let rgb: RGB | null = null;
          let alpha = 1;
          let zp = -1e9;

          if (d2 <= 1) {
            const z = Math.sqrt(1 - d2);
            zp = z;
            // view → body: undo the tilt (about X), then the spin (about Y)
            const by = y * ca + z * sa;
            const bz1 = -y * sa + z * ca;
            const bx = x * cyw - bz1 * syw;
            const bz = x * syw + bz1 * cyw;
            const lat = Math.asin(clamp(by, -1, 1));
            const lon = Math.atan2(bx, bz);
            const band = 0.5 + 0.5 * Math.sin(lat * 7 + 1.3 * Math.sin(lon * 2 + look.seed));
            let si = 0.45 + 0.3 * band;
            let cr = base[0] * (0.72 + 0.4 * band);
            let cg = base[1] * (0.72 + 0.4 * band);
            let cb = base[2] * (0.72 + 0.4 * band);
            let logo = 0;
            if (skin) {
              const LW = 1.0;
              const LH = 0.95;
              for (let k = 0; k < 2; k++) {
                let dl = lon - k * Math.PI;
                if (dl > Math.PI) dl -= 2 * Math.PI;
                if (dl < -Math.PI) dl += 2 * Math.PI;
                const la = lat - 0.25;
                if (dl > -LW && dl < LW && la > -LH && la < LH) {
                  const u = Math.floor(((dl / LW + 1) / 2) * (skin.S - 1));
                  const v = Math.floor(((1 - la / LH) / 2) * (skin.S - 1));
                  const j = v * skin.S + u;
                  logo = skin.mask[j];
                  if (logo > 0) {
                    cr += (skin.col[j * 3] - cr) * logo;
                    cg += (skin.col[j * 3 + 1] - cg) * logo;
                    cb += (skin.col[j * 3 + 2] - cb) * logo;
                    si += (1 - si) * logo;
                  }
                }
              }
            }
            // clouds = volatility
            const cn = Math.sin(lon * 3 + t * 0.22 + look.seed) * Math.sin(lat * 5 + lon * 1.7 - t * 0.1);
            const cloud = clamp((cn - (1 - look.clouds * 1.1)) * 2.5) * (1 - logo);
            if (cloud > 0) {
              cr += (235 - cr) * cloud * 0.75;
              cg += (240 - cg) * cloud * 0.75;
              cb += (255 - cb) * cloud * 0.75;
              si += (0.75 - si) * cloud;
            }
            const diff = Math.max(0, x * L[0] + y * L[1] + z * L[2]);
            const light = 0.16 + 0.84 * diff;
            const k = Math.round(clamp(logo > 0.5 ? 0.75 + 0.25 * light : si * light * 1.1) * (RAMP.length - 1));
            ch = cloud > 0.55 ? "~" : RAMP[Math.max(1, k)];
            const lum = 0.3 + 0.95 * light + 0.6 * logo * (1 - light);
            rgb = [cr * lum, cg * lum, cb * lum];
          } else if (d2 < 1.2) {
            // atmosphere tinted by today's move
            const dd = Math.sqrt(d2);
            const f = 1 - (dd - 1) / (Math.sqrt(1.2) - 1);
            ch = f > 0.55 ? ":" : ".";
            rgb = glow;
            alpha = f * 0.75;
          }

          // ring = distance from the all-time high
          if (ringed && Math.abs(sa) > 0.02) {
            const zr = (-y * ca) / sa;
            const rr = Math.sqrt(d2 + zr * zr);
            if (rr > r0 && rr < r1 && zr > zp) {
              const q = (rr - r0) / (r1 - r0);
              ch = q < 0.3 ? "=" : q < 0.75 ? "-" : ".";
              const lit = 0.35 + 0.65 * look.ring;
              rgb = ringCol;
              alpha = lit * (zr < 0 && d2 < 1.6 ? 0.55 : 1);
              zp = zr;
            }
          }
          if (ch) {
            depth[idx] = zp;
            queue(`rgba(${q8(rgb![0])},${q8(rgb![1])},${q8(rgb![2])},${Math.round(alpha * 20) / 20})`, ch, c * cw, row * chh);
          }
        }
      }

      for (const [color, b] of buckets) {
        ctx.fillStyle = color;
        for (let i = 0; i < b.length; i += 3) if (b[i] >= 0) ctx.fillText(GLYPHS[b[i]], b[i + 1], b[i + 2]);
      }
      for (const [color, ch, x, y] of extra) {
        ctx.fillStyle = color;
        ctx.fillText(ch, x, y);
      }

      // moons = Solana pools
      for (const m of moons) {
        const ang = m.phase + t * m.speed;
        const mx = Math.cos(ang) * m.dist;
        const mz0 = Math.sin(ang) * m.dist;
        const my0 = m.incl;
        // body → view: tilt about X
        const vy = my0 * ca - mz0 * sa;
        const vz = my0 * sa + mz0 * ca;
        const sx = cx + mx * R;
        const sy = cy - vy * R;
        const mr = Math.max(m.rad * R, cw * 0.8);
        const c0 = Math.max(0, Math.floor((sx - mr) / cw));
        const c1 = Math.min(cols - 1, Math.ceil((sx + mr) / cw));
        const q0 = Math.max(0, Math.floor((sy - mr) / chh));
        const q1 = Math.min(rows - 1, Math.ceil((sy + mr) / chh));
        for (let row = q0; row <= q1; row++)
          for (let c = c0; c <= c1; c++) {
            const nx = ((c + 0.5) * cw - sx) / mr;
            const ny = -((row + 0.5) * chh - sy) / mr;
            const e = nx * nx + ny * ny;
            if (e > 1) continue;
            const nz = Math.sqrt(1 - e);
            const z = vz + (nz * mr) / R;
            const idx = row * cols + c;
            if (z < depth[idx]) continue;
            const light = 0.15 + 0.85 * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
            ctx.clearRect(c * cw, row * chh, cw, chh);
            ctx.fillStyle = `rgb(${(70 + 120 * light) | 0},${(80 + 120 * light) | 0},${(105 + 120 * light) | 0})`;
            ctx.fillText(RAMP[Math.max(2, Math.round(light * (RAMP.length - 1)))], c * cw, row * chh);
          }
      }
    };

    let raf = 0;
    let visible = true;
    let last = performance.now();
    let t = 0;
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!st.drag) {
        st.yaw += spin * dt + st.vyaw;
        st.vyaw *= 0.93;
        st.pitch *= 0.985;
      }
      if (!reduce) t += dt;
      acc += dt;
      // the small gallery planets redraw at ~30 fps, the big one every frame
      if (hero || acc >= 1 / 32 || st.drag) {
        acc = 0;
        draw(t);
      }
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
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    draw(0);
    // the logo arrives a moment later: redraw even when paused
    const repaint = setInterval(() => !raf && draw(t), 400);

    const down = (e: PointerEvent) => {
      st.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
      cv.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const g = st.drag;
      if (!g) return;
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      g.x = e.clientX;
      g.y = e.clientY;
      if (Math.abs(e.clientX - g.sx) + Math.abs(e.clientY - g.sy) > 5) g.moved = true;
      const k = hero ? 0.008 : 0.02;
      st.yaw += dx * k;
      st.vyaw = dx * k * 0.5;
      st.pitch = clamp(st.pitch + dy * k * 0.6, -0.9, 0.9);
      start();
    };
    const up = (e: PointerEvent) => {
      if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId);
      const moved = st.drag?.moved;
      st.drag = null;
      if (moved) {
        // a drag is not a click: keep the gallery link from opening
        const stop = (ev: Event) => {
          ev.preventDefault();
          ev.stopPropagation();
        };
        cv.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => cv.removeEventListener("click", stop, { capture: true }), 50);
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      st.zoom = clamp(st.zoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.6, 1.9);
      start();
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    if (hero) cv.addEventListener("wheel", wheel, { passive: false });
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
      document.removeEventListener("visibilitychange", onVis);
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel);
    };
  }, [look, image, size]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label ?? "ASCII planet of the stock"}
      className={`block w-full cursor-grab select-none active:cursor-grabbing ${size === "hero" ? "touch-none" : "touch-pan-y"} ${className}`}
    />
  );
}
