// Same-origin copy of a CoinGecko coin logo, so the ASCII renderer can read its pixels
// (a logo the page already showed in an <img> may sit in the browser cache without CORS headers).
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u") ?? "";
  let src: URL;
  try {
    src = new URL(u);
  } catch {
    return new Response("bad url", { status: 400 });
  }
  if (src.protocol !== "https:" || src.hostname !== "coin-images.coingecko.com") return new Response("not allowed", { status: 400 });
  const r = await fetch(src);
  const type = r.headers.get("content-type") ?? "";
  if (!r.ok || !type.startsWith("image/")) return new Response("not found", { status: 404 });
  return new Response(r.body, {
    headers: { "content-type": type, "cache-control": "public, max-age=86400, s-maxage=604800, immutable" },
  });
}
