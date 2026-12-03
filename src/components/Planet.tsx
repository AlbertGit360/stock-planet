"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Look } from "@/lib/look";

/** Seeded pseudo-random numbers, so a stock always gets the same surface. */
function rng(seed: number) {
  let s = seed || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Banded gas-giant surface drawn on a canvas. */
function surfaceTexture(hue: number, seed: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(seed);
  for (let y = 0; y < c.height; y++) {
    const band = Math.sin(y / (6 + r() * 2) + seed) * 0.5 + Math.sin(y / 23 + seed * 2) * 0.5;
    const l = 42 + band * 14 + r() * 4;
    const h = hue + band * 12;
    g.fillStyle = `hsl(${h}, ${55 + band * 15}%, ${l}%)`;
    g.fillRect(0, y, c.width, 1);
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `hsla(${hue + (r() - 0.5) * 30}, 60%, ${35 + r() * 30}%, 0.35)`;
    g.beginPath();
    g.ellipse(r() * c.width, r() * c.height, 10 + r() * 40, 3 + r() * 8, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cloudTexture(seed: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(seed + 7);
  for (let i = 0; i < 160; i++) {
    const x = r() * c.width;
    const y = r() * c.height;
    const rad = 8 + r() * 30;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, "rgba(255,255,255,0.8)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return new THREE.CanvasTexture(c);
}

export function Planet({ look, className = "h-[420px]" }: { look: Look; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.set(0, 1.2, 5.2);

    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(5, 3, 4);
    scene.add(sun);

    // Stars
    const r = rng(look.seed + 3);
    const starGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(900 * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = (r() - 0.5) * 60;
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05 })));

    const system = new THREE.Group();
    system.rotation.z = 0.35;
    scene.add(system);

    const surface = surfaceTexture(look.hue, look.seed);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(look.radius, 64, 64), new THREE.MeshStandardMaterial({ map: surface, roughness: 0.9 }));
    system.add(planet);

    const cloudTex = cloudTexture(look.seed);
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(look.radius * 1.02, 64, 64),
      new THREE.MeshStandardMaterial({ map: cloudTex, transparent: true, opacity: look.clouds, depthWrite: false }),
    );
    system.add(clouds);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(look.radius * 1.12, 48, 48),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(`hsl(${look.hue}, 80%, 60%)`), transparent: true, opacity: 0.08, side: THREE.BackSide }),
    );
    system.add(glow);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(look.radius * 1.35, look.radius * (1.45 + look.ring * 0.45), 96),
      new THREE.MeshBasicMaterial({ color: 0xf5d68a, transparent: true, opacity: 0.12 + look.ring * 0.6, side: THREE.DoubleSide }),
    );
    ring.rotation.x = Math.PI / 2.3;
    system.add(ring);

    const moons = look.moons.map((m, i) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(m.size, 24, 24),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(`hsl(${200 + i * 25}, 25%, 70%)`), roughness: 1 }),
      );
      const pivot = new THREE.Group();
      pivot.rotation.x = (i % 2 ? 1 : -1) * 0.15 * i;
      mesh.position.x = m.distance;
      pivot.add(mesh);
      scene.add(pivot);
      return { pivot, speed: m.speed, phase: i * 1.7 };
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 2.5;
    controls.maxDistance = 9;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let raf = 0;
    const tick = () => {
      const dt = reduce ? 0 : clock.getDelta();
      const t = clock.elapsedTime;
      planet.rotation.y += look.spin * dt;
      clouds.rotation.y += look.spin * 1.25 * dt;
      moons.forEach((m) => (m.pivot.rotation.y = m.phase + t * m.speed));
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setSize(W, H);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      surface.dispose();
      cloudTex.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [look]);

  return <div ref={ref} className={`w-full cursor-grab active:cursor-grabbing ${className}`} aria-label="3D planet of the stock" role="img" />;
}
