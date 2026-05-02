import { Prisma, prisma } from "@clawtrade/db";
import { createLogger } from "@clawtrade/logger";
import { signalGenerationLatencyMs } from "@clawtrade/metrics";
import type { MarketSnapshotPayload, RankedOpportunity, SignalPayload } from "@clawtrade/shared-types";
import { signalPayloadSchema } from "@clawtrade/validation";
import { Redis } from "ioredis";

const logger = createLogger("signal-engine");
let redis: Redis | undefined;

function getRedisClient() {
  redis ??= new Redis(process.env.REDIS_URL ?? "redis://localhost:6379");
  return redis;
}

function computeMomentum(snapshot: MarketSnapshotPayload) {
  const candle = snapshot.candles.at(-1)!;
  return ((candle.close - candle.open) / candle.open) * 100;
}

function computeMeanReversion(snapshot: MarketSnapshotPayload) {
  const candle = snapshot.candles.at(-1)!;
  return ((candle.close - snapshot.ticker) / snapshot.ticker) * -100;
}

function computeVolatility(snapshot: MarketSnapshotPayload) {
  const candle = snapshot.candles.at(-1)!;
  return ((candle.high - candle.low) / candle.close) * 100;
}

export function deriveSignals(snapshot: MarketSnapshotPayload, marketSnapshotId: string): SignalPayload[] {
  const observedAt = new Date().toISOString();
  return [
    {
      symbol: snapshot.symbol,
      strategy: "momentum_breakout",
      score: computeMomentum(snapshot),
      confidence: Math.min(1, Math.abs(computeMomentum(snapshot)) / 2),
      rationale: "Breakout score from last 1m candle delta.",
      marketSnapshotId,
      createdAt: observedAt
    },
    {
      symbol: snapshot.symbol,
      strategy: "mean_reversion",
      score: computeMeanReversion(snapshot),
      confidence: Math.min(1, Math.abs(computeMeanReversion(snapshot)) / 2),
      rationale: "Mean reversion score from spot displacement.",
      marketSnapshotId,
      createdAt: observedAt
    },
    {
      symbol: snapshot.symbol,
      strategy: "volatility_filter",
      score: computeVolatility(snapshot),
      confidence: Math.min(1, computeVolatility(snapshot) / 5),
      rationale: "Volatility filter derived from range compression.",
      marketSnapshotId,
      createdAt: observedAt
    }
  ].map((signal) => signalPayloadSchema.parse(signal));
}

export async function persistSignals(snapshotId: string) {
  const timer = signalGenerationLatencyMs.startTimer();
  try {
    const snapshot = await prisma.marketSnapshot.findUniqueOrThrow({
      where: { id: snapshotId },
      include: { symbol: { include: { venue: true } } }
    });

    const payload = {
      venue: snapshot.symbol.venue.name,
      symbol: snapshot.symbol.ticker,
      ticker: snapshot.ticker,
      candles: snapshot.candles as unknown as MarketSnapshotPayload["candles"],
      orderBook: snapshot.orderBook as unknown as MarketSnapshotPayload["orderBook"],
      fundingRate: snapshot.fundingRate as unknown as MarketSnapshotPayload["fundingRate"],
      observedAt: snapshot.observedAt.toISOString()
    };

    const derived = deriveSignals(payload, snapshot.id);
    const records = await Promise.all(
      derived.map(async (signal) => {
        const created = await prisma.signal.create({
          data: {
            symbolId: snapshot.symbolId,
            marketSnapshotId: snapshot.id,
            strategy: signal.strategy,
            score: signal.score,
            confidence: signal.confidence,
            rationale: signal.rationale
          }
        });

        await prisma.auditEvent.create({
          data: {
            actor: "signal-engine",
            entityType: "Signal",
            entityId: created.id,
            action: "generated",
            payload: signal as unknown as Prisma.InputJsonValue,
            correlationId: `sig-${Date.now()}`,
            signalId: created.id
          }
        });

        return created;
      })
    );

    await getRedisClient().xadd(
      "signals:generated",
      "*",
      "payload",
      JSON.stringify({ snapshotId, signalIds: records.map((r) => r.id) })
    );
    return records;
  } finally {
    timer();
  }
}

export async function getRankedOpportunities(limit = 10): Promise<RankedOpportunity[]> {
  const signals = await prisma.signal.findMany({
    orderBy: [{ score: "desc" }, { confidence: "desc" }],
    take: limit,
    include: { symbol: true }
  });

  return signals.map((signal) => ({
    signalId: signal.id,
    symbol: signal.symbol.ticker,
    score: signal.score,
    confidence: signal.confidence,
    strategy: signal.strategy
  }));
}

export async function startSignalConsumer() {
  if (process.env.NODE_ENV === "test") {
    return;
  }

  let lastId = "0-0";
  for (;;) {
    const response = await getRedisClient().xread("BLOCK", 5000, "STREAMS", "market:snapshots", lastId);
    if (!response) {
      continue;
    }

    for (const [, messages] of response) {
      for (const [id, values] of messages) {
        lastId = id;
        const payloadIndex = values.findIndex((value: string) => value === "payload");
        const payload = JSON.parse(values[payloadIndex + 1] ?? "{}") as { snapshotId?: string };
        if (payload.snapshotId) {
          await persistSignals(payload.snapshotId);
          logger.info({ snapshotId: payload.snapshotId }, "signals generated");
        }
      }
    }
  }
}
