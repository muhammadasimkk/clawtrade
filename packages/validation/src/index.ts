import { z } from "zod";

const isoDate = z.string().datetime();

export const tradeIntentSchema = z.object({
  intentId: z.string().min(1),
  symbol: z.string().min(2),
  venue: z.string().min(2),
  side: z.enum(["buy", "sell"]),
  quantity: z.number().positive(),
  limitPrice: z.number().positive().optional(),
  leverage: z.number().positive().max(20),
  signalId: z.string().min(1).optional(),
  rationale: z.string().min(4),
  requestedMode: z.enum(["paper", "live"]),
  correlationId: z.string().min(8),
  createdAt: isoDate
});

export const riskDecisionSchema = z.object({
  intentId: z.string().min(1),
  status: z.enum(["approved", "rejected"]),
  approvedQuantity: z.number().nonnegative(),
  approvedMode: z.enum(["paper", "live"]),
  reasons: z.array(z.string().min(1)).min(1),
  correlationId: z.string().min(8),
  createdAt: isoDate
});

export const orderRequestSchema = z.object({
  orderId: z.string().min(1),
  intentId: z.string().min(1),
  symbol: z.string().min(2),
  side: z.enum(["buy", "sell"]),
  quantity: z.number().positive(),
  limitPrice: z.number().positive().optional(),
  idempotencyKey: z.string().min(8),
  requestedAt: isoDate
});

export const positionSnapshotSchema = z.object({
  symbol: z.string().min(2),
  quantity: z.number(),
  entryPrice: z.number().nonnegative(),
  markPrice: z.number().nonnegative(),
  unrealizedPnl: z.number(),
  mode: z.enum(["paper", "live"]),
  updatedAt: isoDate
});

export const incidentPayloadSchema = z.object({
  incidentId: z.string().min(1),
  severity: z.enum(["low", "medium", "high", "critical"]),
  category: z.enum(["stale_order", "orphan_position", "drift", "system", "manual"]),
  summary: z.string().min(4),
  details: z.record(z.unknown()),
  correlationId: z.string().min(8),
  createdAt: isoDate
});

export const agentDecisionPayloadSchema = z.object({
  agent: z.enum([
    "market-supervisor",
    "entry-gate",
    "exit-decider",
    "incident-reconciler",
    "learning-reflector"
  ]),
  action: z.enum(["allow", "deny", "hold", "summarize"]),
  summary: z.string().min(4),
  confidence: z.number().min(0).max(1),
  output: z.record(z.unknown()),
  correlationId: z.string().min(8),
  createdAt: isoDate
});

export const marketSnapshotPayloadSchema = z.object({
  venue: z.string().min(2),
  symbol: z.string().min(2),
  ticker: z.number().positive(),
  candles: z.array(
    z.object({
      open: z.number().positive(),
      high: z.number().positive(),
      low: z.number().positive(),
      close: z.number().positive(),
      volume: z.number().nonnegative(),
      timeframe: z.literal("1m"),
      timestamp: isoDate
    })
  ).min(1),
  orderBook: z.object({
    bestBid: z.number().positive(),
    bestAsk: z.number().positive(),
    spreadBps: z.number().nonnegative(),
    imbalance: z.number().min(-1).max(1)
  }),
  fundingRate: z.object({
    rate: z.number(),
    nextFundingAt: isoDate
  }),
  observedAt: isoDate
});

export const signalPayloadSchema = z.object({
  symbol: z.string().min(2),
  strategy: z.enum(["momentum_breakout", "mean_reversion", "volatility_filter"]),
  score: z.number(),
  confidence: z.number().min(0).max(1),
  rationale: z.string().min(4),
  marketSnapshotId: z.string().min(1),
  createdAt: isoDate
});
