import type { MarketSnapshotPayload, OrderRequest } from "@clawtrade/shared-types";

export interface MarketVenueAdapter {
  venue: string;
  fetchSnapshot(symbol: string): Promise<MarketSnapshotPayload>;
}

export interface ExecutionVenueAdapter {
  venue: string;
  placeOrder(request: OrderRequest): Promise<{ externalOrderId: string; status: "accepted" | "rejected" }>;
  cancelOrder(orderId: string): Promise<void>;
  replaceOrder(request: OrderRequest): Promise<{ externalOrderId: string; status: "accepted" | "rejected" }>;
}

export class MockPaperVenueAdapter implements MarketVenueAdapter {
  public readonly venue = "paper";

  async fetchSnapshot(symbol: string): Promise<MarketSnapshotPayload> {
    const now = new Date();
    const base = symbol.startsWith("BTC") ? 68_000 : 3_500;

    return {
      venue: this.venue,
      symbol,
      ticker: base + Math.random() * 50,
      candles: [
        {
          open: base - 10,
          high: base + 20,
          low: base - 20,
          close: base + 5,
          volume: 1_000 + Math.random() * 50,
          timeframe: "1m",
          timestamp: now.toISOString()
        }
      ],
      orderBook: {
        bestBid: base - 1,
        bestAsk: base + 1,
        spreadBps: 0.3,
        imbalance: 0.2
      },
      fundingRate: {
        rate: 0.0001,
        nextFundingAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString()
      },
      observedAt: now.toISOString()
    };
  }
}

export class MockExecutionAdapter implements ExecutionVenueAdapter {
  public readonly venue = "paper";

  async placeOrder(request: OrderRequest) {
    return { externalOrderId: `paper-${request.orderId}`, status: "accepted" as const };
  }

  async cancelOrder(_orderId: string): Promise<void> {}

  async replaceOrder(request: OrderRequest) {
    return { externalOrderId: `paper-${request.orderId}-replace`, status: "accepted" as const };
  }
}
