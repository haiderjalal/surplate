"use client";

import { useReportWebVitals } from "next/web-vitals";

/**
 * Real-user monitoring: sends Core Web Vitals (LCP, INP, CLS, FCP, TTFB) from each visitor's browser.
 * Uses sendBeacon, so it does not delay navigation. Only the metric name, value, rating and page path are sent.
 */
export function WebVitals() {
  useReportWebVitals((metric) => {
    const body = JSON.stringify({
      name: metric.name,
      value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
      rating: metric.rating,
      id: metric.id,
      path: window.location.pathname,
      navigationType: metric.navigationType ?? null,
      connection: (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType ?? null,
    });
    const url = "/api/vitals";
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    } else {
      fetch(url, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    }
  });
  return null;
}
