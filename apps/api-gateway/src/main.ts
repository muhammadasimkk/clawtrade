import Fastify from "fastify";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "api-gateway",
  timestamp: new Date().toISOString()
}));

app.get("/routes", async () => ({
  operatorApi: process.env.OPERATOR_API_URL ?? "http://operator-api:4006",
  signalEngine: process.env.SIGNAL_ENGINE_URL ?? "http://signal-engine:4002"
}));

const port = Number(process.env.PORT ?? 4000);
await app.listen({ host: "0.0.0.0", port });
