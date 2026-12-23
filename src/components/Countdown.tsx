"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/money";

/** Live countdown to a deadline. Renders nothing until mounted to avoid hydration mismatch. */
export function Countdown({ to, prefix = "Closes in" }: { to: string; prefix?: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  if (now === null) return <span className="tabular-nums">&nbsp;</span>;
  const remaining = target - now;
  return (
    <span className="tabular-nums">
      {remaining <= 0 ? "Order window closed" : `${prefix} ${formatCountdown(remaining)}`}
    </span>
  );
}
