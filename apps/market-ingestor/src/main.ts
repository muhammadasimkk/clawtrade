import Fastify from "fastify";
import { registry } from "@clawtrade/metrics";
import { ingestOnce, startIngestionLoop } from "./service.js";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "market-ingestor",
  timestamp: new Date().toISOString()
}));

app.get("/metrics", async (_, reply) => {
  reply.header("Content-Type", registry.contentType);
  return registry.metrics();
});

app.post("/internal/ingest/:symbol", async (request) => {
  const symbol = (request.params as { symbol: string }).symbol;
  return ingestOnce(symbol);
});

const port = Number(process.env.PORT ?? 4001);
await app.listen({ host: "0.0.0.0", port });
startIngestionLoop();
