// Shapes returned by Supabase queries. Keep in sync with supabase/migrations/0001_init.sql.

export type ListingStatus = "live" | "sold_out" | "expired" | "cancelled";
export type OrderStatus = "pending_payment" | "paid" | "picked_up" | "cancelled" | "expired";

export type Restaurant = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  cuisine: string | null;
  address: string;
  city: string;
  status: "pending" | "approved" | "suspended";
  stripe_charges_enabled: boolean;
  created_at: string;
};

export type Listing = {
  id: string;
  restaurant_id: string;
  title: string;
  description: string | null;
  image_path: string | null;
  dietary_tags: string[];
  quantity_total: number;
  quantity_left: number;
  original_price_cents: number;
  sale_price_cents: number;
  order_opens_at: string;
  order_closes_at: string;
  pickup_start: string;
  pickup_end: string;
  status: ListingStatus;
  restaurants?: Pick<Restaurant, "id" | "name" | "city" | "cuisine"> | null;
};

export type Order = {
  id: string;
  listing_id: string;
  restaurant_id: string;
  listing_title: string;
  restaurant_name: string;
  pickup_start: string;
  pickup_end: string;
  quantity: number;
  unit_price_cents: number;
  subtotal_cents: number;
  customer_fee_cents: number;
  total_cents: number;
  commission_cents: number;
  restaurant_payout_cents: number;
  pickup_code: string;
  status: OrderStatus;
  expires_at: string;
  paid_at: string | null;
  picked_up_at: string | null;
  created_at: string;
};

/** The columns the restaurant dashboard reads. Keeping these narrow keeps dashboard payloads small. */
export type ListingSummary = Pick<
  Listing,
  | "id"
  | "title"
  | "image_path"
  | "original_price_cents"
  | "sale_price_cents"
  | "quantity_total"
  | "quantity_left"
  | "pickup_start"
  | "pickup_end"
  | "status"
>;

export type OrderSummary = Pick<
  Order,
  "id" | "listing_title" | "quantity" | "status" | "pickup_code" | "restaurant_payout_cents" | "created_at"
>;
