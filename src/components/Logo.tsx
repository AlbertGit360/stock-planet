/** Ringed planet mark, drawn like the ASCII planets: dots for the sphere, a gold ring. */
export function LogoMark({ size = 28 }: { size?: number }) {
  const dots: [number, number, number][] = [];
  for (let y = -10; y <= 10; y += 3.2)
    for (let x = -10; x <= 10; x += 3.2) {
      const d = Math.hypot(x, y);
      if (d <= 9.6) dots.push([16 + x, 16 + y, Math.max(0.25, 1 - Math.hypot(x + 4, y + 4) / 15)]);
    }
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <ellipse cx="16" cy="16" rx="15" ry="5" transform="rotate(-18 16 16)" fill="none" stroke="#f5d68a" strokeOpacity=".35" strokeWidth="1.6" />
      {dots.map(([x, y, o], i) => (
        <circle key={i} cx={x} cy={y} r="1.25" fill="#a5b4fc" opacity={o} />
      ))}
      <path d="M1.7 20.6 A15 5 -18 0 0 30.3 11.4" transform="rotate(0)" fill="none" stroke="#f5d68a" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-semibold">
      <LogoMark />
      <span className="font-mono tracking-tight">
        Stock<span className="text-indigo-300">Planet</span>
      </span>
    </span>
  );
}
