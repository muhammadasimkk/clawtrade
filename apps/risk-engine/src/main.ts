import Fastify from "fastify";
import { registry } from "@clawtrade/metrics";
import { assessTradeIntent } from "./service.js";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "risk-engine",
  timestamp: new Date().toISOString()
}));

app.get("/metrics", async (_, reply) => {
  reply.header("Content-Type", registry.contentType);
  return registry.metrics();
});

app.post("/internal/assess", async (request) => assessTradeIntent(request.body as never));

const port = Number(process.env.PORT ?? 4003);
await app.listen({ host: "0.0.0.0", port });
