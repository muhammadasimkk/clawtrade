import { loadEnv } from "@clawtrade/config";
import { Prisma, prisma } from "@clawtrade/db";
import { createLogger } from "@clawtrade/logger";
import { ingestLatencyMs } from "@clawtrade/metrics";
import type { MarketSnapshotPayload } from "@clawtrade/shared-types";
import { marketSnapshotPayloadSchema } from "@clawtrade/validation";
import { MockPaperVenueAdapter } from "@clawtrade/venue-adapters";
import { Redis } from "ioredis";

const logger = createLogger("market-ingestor");
const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379");
const feed = new MockPaperVenueAdapter();

export async function persistSnapshot(input: MarketSnapshotPayload) {
  const payload = marketSnapshotPayloadSchema.parse(input);
  const venue = await prisma.venue.upsert({
    where: { name: payload.venue },
    update: { isPaper: payload.venue === "paper" },
    create: { name: payload.venue, isPaper: payload.venue === "paper" }
  });

  const [baseAsset, quoteAsset] = payload.symbol.split("-");
  const symbol = await prisma.symbol.upsert({
    where: { venueId_ticker: { venueId: venue.id, ticker: payload.symbol } },
    update: {},
    create: {
      venueId: venue.id,
      ticker: payload.symbol,
      baseAsset: baseAsset ?? payload.symbol,
      quoteAsset: quoteAsset ?? "USD"
    }
  });

  const snapshot = await prisma.marketSnapshot.create({
    data: {
      venueId: venue.id,
      symbolId: symbol.id,
      observedAt: new Date(payload.observedAt),
      ticker: payload.ticker,
      candles: payload.candles,
      orderBook: payload.orderBook,
      fundingRate: payload.fundingRate,
      auditEvents: {
        create: {
          actor: "market-ingestor",
          entityType: "MarketSnapshot",
          entityId: "pending",
          action: "ingested",
          payload: payload as unknown as Prisma.InputJsonValue,
          correlationId: `mkt-${Date.now()}`
        }
      }
    },
    include: { auditEvents: true }
  });

  await prisma.auditEvent.update({
    where: { id: snapshot.auditEvents[0]!.id },
    data: { entityId: snapshot.id, marketSnapshotId: snapshot.id }
  });

  await redis.xadd("market:snapshots", "*", "payload", JSON.stringify({ snapshotId: snapshot.id, ...payload }));
  return snapshot;
}

export async function ingestOnce(symbol: string) {
  const timer = ingestLatencyMs.startTimer();
  try {
    const snapshot = await feed.fetchSnapshot(symbol);
    const persisted = await persistSnapshot(snapshot);
    logger.info({ symbol, snapshotId: persisted.id }, "market snapshot ingested");
    return persisted;
  } finally {
    timer();
  }
}

export function startIngestionLoop() {
  const env = loadEnv();
  const symbols = (process.env.MARKET_SYMBOLS ?? "BTC-USD,ETH-USD")
    .split(",")
    .map((symbol) => symbol.trim())
    .filter(Boolean);
  const intervalMs = Number(process.env.INGEST_INTERVAL_MS ?? 5000);

  if (env.NODE_ENV === "test") {
    return;
  }

  setInterval(() => {
    void Promise.all(symbols.map((symbol) => ingestOnce(symbol))).catch((error: unknown) => {
      logger.error({ error }, "ingestion loop failed");
    });
  }, intervalMs);
}
