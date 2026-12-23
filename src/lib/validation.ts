import { z } from "zod";
import { DIETARY_TAGS, LIMITS } from "./config";

// Every server action and route validates input with these schemas before touching the database.

const uuid = z.uuid();

export const signInSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(8).max(128),
  next: z
    .string()
    .max(300)
    .optional()
    .transform((v) => v ?? "/account")
    .refine((v) => v.startsWith("/") && !v.startsWith("//"), "Invalid redirect"),
});

export const signUpSchema = signInSchema.extend({
  fullName: z.string().trim().min(1).max(120),
  role: z.enum(["customer", "restaurant"]),
});

export const restaurantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  cuisine: z.string().trim().max(60).optional().or(z.literal("")),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  address: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(80),
});

export const listingSchema = z
  .object({
    title: z.string().trim().min(2).max(140),
    description: z.string().trim().max(1000).optional().or(z.literal("")),
    quantity: z.coerce.number().int().min(1).max(500),
    originalPriceDollars: z.coerce.number().min(1).max(10000),
    discountPercent: z.coerce.number().int().min(LIMITS.minDiscountPercent).max(LIMITS.maxDiscountPercent),
    orderOpensAt: z.iso.datetime(),
    orderClosesAt: z.iso.datetime(),
    pickupStart: z.iso.datetime(),
    pickupEnd: z.iso.datetime(),
    dietaryTags: z.array(z.enum(DIETARY_TAGS)).max(10).default([]),
  })
  .refine((v) => new Date(v.orderClosesAt) > new Date(v.orderOpensAt), {
    message: "Order close must be after order open",
    path: ["orderClosesAt"],
  })
  .refine((v) => new Date(v.pickupEnd) > new Date(v.pickupStart), {
    message: "Pickup end must be after pickup start",
    path: ["pickupEnd"],
  })
  .refine((v) => new Date(v.pickupStart) >= new Date(v.orderOpensAt), {
    message: "Pickup cannot start before ordering opens",
    path: ["pickupStart"],
  });

export const imageFileSchema = z.object({
  type: z.enum(LIMITS.imageMimeTypes),
  size: z.number().max(LIMITS.imageMaxBytes),
});

export const checkoutSchema = z.object({
  listingId: uuid,
  quantity: z.coerce.number().int().min(1).max(LIMITS.maxQuantityPerOrder),
});

export const pickupCodeSchema = z.object({
  restaurantId: uuid,
  code: z.string().regex(/^[0-9]{6}$/),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.url().refine((u) => u.startsWith("https://"), "Endpoint must be HTTPS"),
  keys: z.object({
    p256dh: z.string().min(20).max(200),
    auth: z.string().min(8).max(100),
  }),
  city: z.string().max(80).nullable(),
});

export const adminSettingsSchema = z.object({
  commissionPercent: z.coerce.number().min(0).max(30),
  customerFeePercent: z.coerce.number().min(0).max(10),
});

export function parseForm<T extends z.ZodType>(schema: T, data: Record<string, FormDataEntryValue | null>) {
  const plain: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    plain[k] = typeof v === "string" ? v : v ?? undefined;
  }
  return schema.safeParse(plain);
}

export function formToObject(formData: FormData): Record<string, FormDataEntryValue | null> {
  const out: Record<string, FormDataEntryValue | null> = {};
  formData.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

/** Only allow same-site relative redirects. Prevents open-redirect abuse via ?next=. */
export function safeNextPath(next: string | null | undefined, fallback = "/account"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
