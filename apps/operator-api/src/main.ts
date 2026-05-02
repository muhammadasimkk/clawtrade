import Fastify from "fastify";
import { prisma } from "@clawtrade/db";
import { currentMode, recordOperatorAction } from "./service.js";

const app = Fastify({ logger: false });

app.addHook("onRequest", async (request, reply) => {
  const token = request.headers.authorization?.replace("Bearer ", "");
  if (token !== (process.env.OPERATOR_API_TOKEN ?? "change-me")) {
    reply.code(401);
    throw new Error("unauthorized");
  }
});

app.get("/health", async () => ({
  status: "ok",
  service: "operator-api",
  timestamp: new Date().toISOString()
}));

app.get("/mode", async () => currentMode());
app.post("/pause", async () => ({ correlationId: await recordOperatorAction("operator", "pause", {}) }));
app.post("/resume", async () => ({ correlationId: await recordOperatorAction("operator", "resume", {}) }));
app.post("/flatten", async () => ({ correlationId: await recordOperatorAction("operator", "flatten", {}) }));
app.get("/orders", async () => prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 50 }));
app.get("/positions", async () => prisma.position.findMany({ take: 50 }));
app.get("/signals", async () => prisma.signal.findMany({ orderBy: { createdAt: "desc" }, take: 50 }));
app.get("/incidents", async () => prisma.incident.findMany({ orderBy: { createdAt: "desc" }, take: 50 }));

const port = Number(process.env.PORT ?? 4006);
await app.listen({ host: "0.0.0.0", port });
