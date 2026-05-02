import Fastify from "fastify";
import { registry } from "@clawtrade/metrics";
import { reconcileOnce } from "./service.js";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "reconciler",
  timestamp: new Date().toISOString()
}));

app.get("/metrics", async (_, reply) => {
  reply.header("Content-Type", registry.contentType);
  return registry.metrics();
});

app.post("/internal/reconcile", async () => reconcileOnce());

const port = Number(process.env.PORT ?? 4005);
await app.listen({ host: "0.0.0.0", port });
