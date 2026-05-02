import Fastify from "fastify";
import { registry } from "@clawtrade/metrics";
import { cancelOrder, replaceOrder, routeOrder } from "./service.js";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "execution-router",
  timestamp: new Date().toISOString()
}));

app.get("/metrics", async (_, reply) => {
  reply.header("Content-Type", registry.contentType);
  return registry.metrics();
});

app.post("/internal/orders", async (request) => {
  const body = request.body as { intent: never; decision: never };
  return routeOrder(body.intent as never, body.decision as never);
});

app.post("/internal/orders/:orderId/cancel", async (request) => {
  const params = request.params as { orderId: string };
  const body = request.body as { correlationId: string };
  return cancelOrder(params.orderId, body.correlationId);
});

app.post("/internal/orders/replace", async (request) => {
  const body = request.body as { intent: never; decision: never };
  return replaceOrder(body.intent as never, body.decision as never);
});

const port = Number(process.env.PORT ?? 4004);
await app.listen({ host: "0.0.0.0", port });
