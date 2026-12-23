// Central, non-secret configuration. Secrets live only in environment variables (see .env.example).

export const SITE = {
  name: "Surplate",
  tagline: "Great food, after hours.",
  description:
    "Local restaurants list their surplus food at up to 80% off. Order inside the window, pick up on time, save money and food.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export const CURRENCY = (process.env.NEXT_PUBLIC_CURRENCY ?? "usd").toLowerCase();
export const STRIPE_COUNTRY = (process.env.STRIPE_CONNECT_COUNTRY ?? "US").toUpperCase();

export const LIMITS = {
  maxQuantityPerOrder: 10,
  imageMaxBytes: 5 * 1024 * 1024,
  imageMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"] as const,
  checkoutSessionMinutes: 30, // Stripe requires >= 30 minutes
  minDiscountPercent: 10,
  maxDiscountPercent: 80,
} as const;

// Fallbacks used only if the platform_settings row cannot be read.
export const DEFAULT_FEES = {
  commissionBps: Number(process.env.PLATFORM_COMMISSION_BPS ?? 1500), // restaurant pays 15%
  customerFeeBps: Number(process.env.PLATFORM_CUSTOMER_FEE_BPS ?? 500), // customer pays 5% service fee
} as const;

export const DIETARY_TAGS = [
  "vegetarian",
  "vegan",
  "gluten-free",
  "halal",
  "kosher",
  "dairy-free",
  "nut-free",
  "spicy",
] as const;

export const CITIES = ["Austin", "Brooklyn", "Chicago", "Los Angeles", "Miami", "Seattle"] as const;
