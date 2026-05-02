import type { MarketSnapshotPayload, TradeIntent } from "@clawtrade/shared-types";

export const btcSnapshotFixture: MarketSnapshotPayload = {
  venue: "paper",
  symbol: "BTC-USD",
  ticker: 68010,
  candles: [
    {
      open: 67900,
      high: 68050,
      low: 67850,
      close: 68010,
      volume: 1800,
      timeframe: "1m",
      timestamp: new Date().toISOString()
    }
  ],
  orderBook: {
    bestBid: 68000,
    bestAsk: 68020,
    spreadBps: 0.29,
    imbalance: 0.25
  },
  fundingRate: {
    rate: 0.00012,
    nextFundingAt: new Date(Date.now() + 3600_000).toISOString()
  },
  observedAt: new Date().toISOString()
};

export const paperTradeIntentFixture: TradeIntent = {
  intentId: "intent-btc-001",
  symbol: "BTC-USD",
  venue: "paper",
  side: "buy",
  quantity: 0.1,
  leverage: 2,
  rationale: "fixture buy",
  requestedMode: "paper",
  correlationId: "corr-fixture-1",
  createdAt: new Date().toISOString()
};
