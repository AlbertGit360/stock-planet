import type { Look } from "@/lib/look";

/** A cheap CSS planet for the gallery: same color, size and ring rules as the 3D one. */
export function MiniPlanet({ look }: { look: Look }) {
  const size = Math.round(48 + look.radius * 44);
  return (
    <div className="relative flex h-28 items-center justify-center">
      <div
        className="absolute rounded-[50%] border"
        style={{
          width: size * 1.7,
          height: size * 0.45,
          borderColor: `rgba(245, 214, 138, ${0.15 + look.ring * 0.6})`,
          borderWidth: 2 + look.ring * 3,
          transform: "rotate(-18deg)",
        }}
      />
      <div
        className="relative rounded-full"
        style={{
          width: size,
          height: size,
          background: `radial-gradient(circle at 35% 30%, hsl(${look.hue} 70% 70%), hsl(${look.hue} 60% 40%) 55%, hsl(${look.hue} 50% 15%))`,
          boxShadow: `0 0 24px hsla(${look.hue}, 80%, 55%, 0.35)`,
          animation: `planet-spin ${Math.max(4, 40 / (look.spin + 0.2))}s linear infinite`,
        }}
      />
    </div>
  );
}
