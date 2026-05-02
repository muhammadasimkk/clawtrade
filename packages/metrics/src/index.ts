import { Counter, Histogram, Registry, collectDefaultMetrics } from "prom-client";

export const registry = new Registry();
collectDefaultMetrics({ register: registry });

export const ingestLatencyMs = new Histogram({
  name: "ingest_latency_ms",
  help: "Latency for market ingestion in ms",
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000],
  registers: [registry]
});

export const signalGenerationLatencyMs = new Histogram({
  name: "signal_generation_latency_ms",
  help: "Latency for signal generation in ms",
  buckets: [5, 10, 25, 50, 100, 250, 500, 1000],
  registers: [registry]
});

export const riskRejectionsTotal = new Counter({
  name: "risk_rejections_total",
  help: "Count of risk rejections",
  registers: [registry]
});

export const ordersSubmittedTotal = new Counter({
  name: "orders_submitted_total",
  help: "Count of orders submitted",
  registers: [registry]
});

export const ordersFailedTotal = new Counter({
  name: "orders_failed_total",
  help: "Count of failed order submissions",
  registers: [registry]
});

export const reconciliationIncidentsTotal = new Counter({
  name: "reconciliation_incidents_total",
  help: "Count of reconciliation incidents",
  registers: [registry]
});
