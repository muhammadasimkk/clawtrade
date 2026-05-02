import { loadEnv } from "@clawtrade/config";
import { prisma } from "@clawtrade/db";
import { riskRejectionsTotal } from "@clawtrade/metrics";
import { evaluateRisk } from "@clawtrade/risk-rules";
import type { RiskDecision, TradeIntent } from "@clawtrade/shared-types";
import { riskDecisionSchema, tradeIntentSchema } from "@clawtrade/validation";

export async function assessTradeIntent(input: TradeIntent): Promise<RiskDecision> {
  const env = loadEnv();
  const intent = tradeIntentSchema.parse(input);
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
          actor: "risk-engine",
          entityType: "TradeIntent",
          entityId: intent.intentId,
          action: "received",
          payload: intent,
          correlationId: intent.correlationId
        }
      }
    }
  });
  const recentOrders = await prisma.order.findMany({
    where: {
      symbol: intent.symbol,
      createdAt: { gte: new Date(Date.now() - Number(process.env.SYMBOL_COOLDOWN_MINUTES ?? 15) * 60_000) }
    }
  });

  const openPositions = await prisma.position.findMany();
  const decisionCore = evaluateRisk(
    intent,
    {
      maxRiskPerTradeUsd: Number(process.env.MAX_RISK_PER_TRADE_USD ?? 1000),
      maxDailyLossUsd: Number(process.env.MAX_DAILY_LOSS_USD ?? 500),
      maxOpenPositions: Number(process.env.MAX_OPEN_POSITIONS ?? 3),
      leverageCap: Number(process.env.LEVERAGE_CAP ?? 5),
      symbolCooldownMinutes: Number(process.env.SYMBOL_COOLDOWN_MINUTES ?? 15),
      enableLiveTrading: env.liveTradingEnabled,
      globalKillSwitch: env.killSwitchEnabled
    },
    {
      price: intent.limitPrice ?? 100,
      openPositions: openPositions.map((position) => ({
        symbol: position.symbolId,
        quantity: position.quantity,
        entryPrice: position.entryPrice,
        markPrice: position.markPrice,
        unrealizedPnl: position.unrealizedPnl,
        mode: position.mode,
        updatedAt: position.updatedAt.toISOString()
      })),
      dailyRealizedPnlUsd: 0,
      recentIntentSymbols: new Set(recentOrders.map((order) => order.symbol)),
      recentlyRejectedSymbols: new Set(
        (
          await prisma.riskDecision.findMany({
            where: {
              status: "rejected",
              createdAt: { gte: new Date(Date.now() - Number(process.env.SYMBOL_COOLDOWN_MINUTES ?? 15) * 60_000) }
            },
            include: { tradeIntent: true }
          })
        ).map((decision) => decision.tradeIntent.symbol)
      )
    }
  );

  const riskDecision = riskDecisionSchema.parse({
    intentId: intent.intentId,
    status: decisionCore.status,
    approvedQuantity: decisionCore.approvedQuantity,
    approvedMode: intent.requestedMode === "live" && env.liveTradingEnabled ? "live" : "paper",
    reasons: decisionCore.reasons.length ? decisionCore.reasons : ["intent approved"],
    correlationId: intent.correlationId,
    createdAt: new Date().toISOString()
  });

  if (riskDecision.status === "rejected") {
    riskRejectionsTotal.inc();
  }

  await prisma.riskDecision.upsert({
    where: { intentId: riskDecision.intentId },
    update: {
      status: riskDecision.status,
      approvedQuantity: riskDecision.approvedQuantity,
      approvedMode: riskDecision.approvedMode,
      reasons: riskDecision.reasons,
      correlationId: riskDecision.correlationId,
      createdAt: new Date(riskDecision.createdAt)
    },
    create: {
      intentId: riskDecision.intentId,
      status: riskDecision.status,
      approvedQuantity: riskDecision.approvedQuantity,
      approvedMode: riskDecision.approvedMode,
      reasons: riskDecision.reasons,
      correlationId: riskDecision.correlationId,
      createdAt: new Date(riskDecision.createdAt),
      auditEvents: {
        create: {
          actor: "risk-engine",
          entityType: "RiskDecision",
          entityId: riskDecision.intentId,
          action: riskDecision.status,
          payload: riskDecision,
          correlationId: riskDecision.correlationId
        }
      }
    }
  });

  return riskDecision;
}
