import { describe, expect, it } from "vitest";
import { evaluateRisk, type RiskContext, type RiskPolicy } from "./index.js";

const basePolicy: RiskPolicy = {
  maxRiskPerTradeUsd: 1_000,
  maxDailyLossUsd: 500,
  maxOpenPositions: 3,
  leverageCap: 5,
  symbolCooldownMinutes: 15,
  enableLiveTrading: false,
  globalKillSwitch: false
};

const baseContext: RiskContext = {
  price: 100,
  openPositions: [],
  dailyRealizedPnlUsd: 0,
  recentIntentSymbols: new Set(),
  recentlyRejectedSymbols: new Set()
};

describe("evaluateRisk", () => {
  it("approves bounded paper intents", () => {
    const result = evaluateRisk(
      {
        intentId: "intent-1",
        symbol: "BTC-USD",
        venue: "paper",
        side: "buy",
        quantity: 1,
        leverage: 2,
        rationale: "test",
        requestedMode: "paper",
        correlationId: "corr-1",
        createdAt: new Date().toISOString()
      },
      basePolicy,
      baseContext
    );

    expect(result.status).toBe("approved");
  });

  it("rejects live mode when disabled", () => {
    const result = evaluateRisk(
      {
        intentId: "intent-2",
        symbol: "BTC-USD",
        venue: "paper",
        side: "buy",
        quantity: 1,
        leverage: 2,
        rationale: "test",
        requestedMode: "live",
        correlationId: "corr-2",
        createdAt: new Date().toISOString()
      },
      basePolicy,
      baseContext
    );

    expect(result.status).toBe("rejected");
    expect(result.reasons).toContain("live mode disabled");
  });
});
