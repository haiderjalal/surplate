// OpenTelemetry tracing for the Node runtime. Next.js calls register() once per server start.
// Traces cover route handlers, server actions, rendering and fetches, so slow requests can be broken down by span.
// Export is opt-in: set OTEL_EXPORTER_OTLP_ENDPOINT (for example Honeycomb, Grafana Cloud, or a Vercel OTLP endpoint).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { registerOTel } = await import("@vercel/otel");
  registerOTel({ serviceName: "surplate" });
}
