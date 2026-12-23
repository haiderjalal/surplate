const ITEMS = [
  "Bakeries", "Pizza", "Sushi", "Thai", "Café", "Poke", "Ramen", "Tacos", "Mezze", "Vegan kitchens", "Dim sum", "Bagels",
];

/** Infinite, GPU-friendly ticker. The list is duplicated so the -50% translate loops seamlessly. */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="relative overflow-hidden border-y border-ink/10 bg-cream py-5" aria-label="Cuisines on Surplate">
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
        {row.map((item, i) => (
          <span key={`${item}-${i}`} className="flex items-center gap-10 font-display text-2xl font-semibold text-ink/70">
            {item}
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ember" />
          </span>
        ))}
      </div>
    </div>
  );
}
