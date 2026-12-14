import Image from "next/image";

// Attribution required next to every data set from the CoinGecko API.
// Wording and link follow the CoinGecko attribution guide: https://brand.coingecko.com/resources/attribution-guide
export function CoinGeckoAttribution({ className = "", withLogo = false }: { className?: string; withLogo?: boolean }) {
  return (
    <a
      href="https://www.coingecko.com/en/api/?utm_source=stock-planet&utm_medium=referral"
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 text-xs opacity-70 hover:opacity-100 ${className}`}
    >
      {withLogo && <Image src="/coingecko.png" alt="CoinGecko" width={18} height={18} className="rounded-full" />}
      <span>
        Data by <span className="underline">CoinGecko API</span>
      </span>
    </a>
  );
}
