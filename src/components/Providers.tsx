"use client";

import { MotionConfig } from "motion/react";

/** Global motion settings. reducedMotion="user" honours the OS "reduce motion" preference. */
export function Providers({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
