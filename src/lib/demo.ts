import type { Listing } from "@/types";

// Sample inventory for NEXT_PUBLIC_DEMO_MODE=true (design previews and screenshots only).
// Restaurants are fictional. Times are generated relative to "now" so the countdowns look alive.

const HOUR = 3600_000;

export function demoListings(now = Date.now()): Listing[] {
  const mk = (
    i: number,
    title: string,
    restaurant: string,
    cuisine: string,
    city: string,
    original: number,
    discount: number,
    qty: number,
    left: number,
    tags: string[],
    opensInH: number,
    closesInH: number,
  ): Listing => {
    const sale = Math.round((original * (100 - discount)) / 100);
    const opens = new Date(now + opensInH * HOUR).toISOString();
    const closes = new Date(now + closesInH * HOUR).toISOString();
    return {
      id: `00000000-0000-4000-8000-00000000000${i}`,
      restaurant_id: `10000000-0000-4000-8000-00000000000${i}`,
      title,
      description: "Surplus from today's service. Freshly made, packed for pickup.",
      image_path: null,
      dietary_tags: tags,
      quantity_total: qty,
      quantity_left: left,
      original_price_cents: original,
      sale_price_cents: sale,
      order_opens_at: opens,
      order_closes_at: closes,
      pickup_start: new Date(now + (closesInH + 0.5) * HOUR).toISOString(),
      pickup_end: new Date(now + (closesInH + 2) * HOUR).toISOString(),
      status: left === 0 ? "sold_out" : "live",
      restaurants: { id: `10000000-0000-4000-8000-00000000000${i}`, name: restaurant, city, cuisine },
    };
  };

  return [
    mk(1, "Wood-fired margherita pack (x4)", "Ember & Oak", "Pizza", "Brooklyn", 4800, 50, 6, 4, ["vegetarian"], -1, 3),
    mk(2, "Sourdough & seeded loaves", "Sunday Bakehouse", "Bakery", "Seattle", 2400, 60, 10, 7, ["vegan", "dairy-free"], -2, 2),
    mk(3, "Chef's sushi platter", "Nori Dock", "Japanese", "Los Angeles", 3600, 50, 5, 0, ["gluten-free", "dairy-free"], -3, 1),
    mk(4, "Pad thai family pack", "Saffron Street", "Thai", "Austin", 3200, 50, 8, 5, ["spicy", "nut-free"], -0.5, 4),
    mk(5, "Chocolate croissant box", "Crumb Society", "Café", "Chicago", 1800, 70, 12, 9, ["vegetarian"], -1, 2.5),
    mk(6, "Poke bowls, build-your-own", "Tidewater Poke", "Hawaiian", "Miami", 2800, 50, 7, 6, ["gluten-free", "halal"], -0.5, 3.5),
  ];
}
