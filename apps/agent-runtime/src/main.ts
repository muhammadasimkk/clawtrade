import Fastify from "fastify";
import { Prisma, prisma } from "@clawtrade/db";
import { agentDecisionPayloadSchema, incidentPayloadSchema, tradeIntentSchema } from "@clawtrade/validation";
import { runAgentGraph } from "./graph.js";

const app = Fastify({ logger: false });

app.get("/health", async () => ({
  status: "ok",
  service: "agent-runtime",
  timestamp: new Date().toISOString()
}));

app.post("/internal/agents/:agent", async (request) => {
  const agent = (request.params as { agent: "market-supervisor" }).agent;
  const body = request.body as Record<string, unknown>;
  const result = await runAgentGraph({ task: agent as never, payload: body });
  const decision = agentDecisionPayloadSchema.parse(result.decision);

  await prisma.agentDecision.create({
    data: {
      agent: decision.agent,
      action: decision.action,
      summary: decision.summary,
      confidence: decision.confidence,
      output: decision.output as Prisma.InputJsonValue,
      correlationId: decision.correlationId,
      createdAt: new Date(decision.createdAt)
    }
  });

  return decision;
});

app.post("/internal/trade-intents", async (request) => {
  const intent = tradeIntentSchema.parse(request.body);
  const venue = await prisma.venue.upsert({
    where: { name: intent.venue },
    update: { isPaper: intent.requestedMode !== "live" },
    create: { name: intent.venue, isPaper: intent.requestedMode !== "live" }
  });

  await prisma.tradeIntent.upsert({
    where: { id: intent.intentId },
    update: {
      venueId: venue.id,
      signalId: intent.signalId,
      symbol: intent.symbol,
      side: intent.side,
      quantity: intent.quantity,
      limitPrice: intent.limitPrice,
      leverage: intent.leverage,
      rationale: intent.rationale,
      requestedMode: intent.requestedMode,
      correlationId: intent.correlationId,
      createdAt: new Date(intent.createdAt)
    },
    create: {
      id: intent.intentId,
      venueId: venue.id,
      signalId: intent.signalId,
      symbol: intent.symbol,
      side: intent.side,
      quantity: intent.quantity,
      limitPrice: intent.limitPrice,
      leverage: intent.leverage,
      rationale: intent.rationale,
      requestedMode: intent.requestedMode,
      correlationId: intent.correlationId,
      createdAt: new Date(intent.createdAt),
      auditEvents: {
        create: {
          actor: "agent-runtime",
          entityType: "TradeIntent",
          entityId: intent.intentId,
          action: "proposed",
          payload: intent,
          correlationId: intent.correlationId
        }
      }
    }
  });

  return intent;
});
app.post("/internal/incidents/summary", async (request) => incidentPayloadSchema.parse(request.body));

const port = Number(process.env.PORT ?? 4007);
await app.listen({ host: "0.0.0.0", port });
