import { listingImageUrl } from "@/lib/env";

const PALETTES = [
  ["#FF6A3D", "#FFB547"],
  ["#3B2A6B", "#FF6A3D"],
  ["#FFB547", "#FFF6EC"],
  ["#BFE6D0", "#FFB547"],
  ["#ECDCFF", "#FF6A3D"],
  ["#241B4A", "#FFB547"],
] as const;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Photo if one exists, otherwise a branded gradient plate. Keeps cards attractive without photos. */
export function ListingArt({ id, imagePath, alt, className }: { id: string; imagePath: string | null; alt: string; className?: string }) {
  const url = listingImageUrl(imagePath);
  if (url) {
    return <img src={url} alt={alt} loading="lazy" className={`h-full w-full object-cover ${className ?? ""}`} />;
  }
  const [a, b] = PALETTES[hash(id) % PALETTES.length];
  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className ?? ""}`}
      style={{ background: `radial-gradient(circle at 30% 25%, ${b}, ${a} 70%)` }}
    >
      <svg viewBox="0 0 120 120" className="h-[62%] w-[62%] drop-shadow-[0_18px_30px_rgb(23_20_42/0.35)]" aria-hidden="true">
        <circle cx="60" cy="60" r="50" fill="#FFF6EC" opacity="0.95" />
        <circle cx="60" cy="60" r="36" fill="none" stroke={a} strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 6" />
        <circle cx="60" cy="60" r="22" fill={a} opacity="0.85" />
        <circle cx="54" cy="54" r="5" fill="#FFF6EC" opacity="0.7" />
      </svg>
    </div>
  );
}
