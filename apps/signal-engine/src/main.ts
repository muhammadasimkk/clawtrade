import Fastify from "fastify";
import { registry } from "@clawtrade/metrics";
import { getRankedOpportunities, persistSignals, startSignalConsumer } from "./service.js";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "signal-engine",
  timestamp: new Date().toISOString()
}));

app.get("/metrics", async (_, reply) => {
  reply.header("Content-Type", registry.contentType);
  return registry.metrics();
});

app.get("/internal/signals/recent", async () => getRankedOpportunities(20));
app.get("/internal/opportunities", async () => getRankedOpportunities(10));
app.post("/internal/process/:snapshotId", async (request) => {
  const snapshotId = (request.params as { snapshotId: string }).snapshotId;
  return persistSignals(snapshotId);
});

const port = Number(process.env.PORT ?? 4002);
await app.listen({ host: "0.0.0.0", port });
void startSignalConsumer();
