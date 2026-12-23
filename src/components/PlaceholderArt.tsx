import Image from "next/image";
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

/**
 * Listing photo or branded placeholder.
 * Photos go through next/image: AVIF or WebP when the browser supports it, responsive sizes,
 * lazy loading by default. Set priority only for the first visible image above the fold.
 */
export function ListingArt({
  id,
  imagePath,
  alt,
  className,
  priority = false,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
}: {
  id: string;
  imagePath: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const url = listingImageUrl(imagePath);
  if (url) {
    return (
      <div className={`relative h-full w-full ${className ?? ""}`}>
        <Image
          src={url}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          className="object-cover"
        />
      </div>
    );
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
