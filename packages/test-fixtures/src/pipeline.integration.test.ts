import { describe, expect, it } from "vitest";
import { btcSnapshotFixture, paperTradeIntentFixture } from "./index.js";
import { deriveSignals } from "../../../apps/signal-engine/src/service.js";
import { evaluateRisk } from "../../risk-rules/src/index.js";
import { buildOrderRequest } from "../../../apps/execution-router/src/service.js";

describe("paper trading pipeline", () => {
  it("flows from market snapshot to signal to risk to order request", () => {
    const signals = deriveSignals(btcSnapshotFixture, "snapshot-1");
    const strongest = [...signals].sort((a, b) => b.score - a.score)[0];
    expect(strongest).toBeDefined();

    const risk = evaluateRisk(
      { ...paperTradeIntentFixture, signalId: strongest!.marketSnapshotId },
      {
        maxRiskPerTradeUsd: 10_000,
        maxDailyLossUsd: 1_000,
        maxOpenPositions: 5,
        leverageCap: 5,
        symbolCooldownMinutes: 15,
        enableLiveTrading: false,
        globalKillSwitch: false
      },
      {
        price: btcSnapshotFixture.ticker,
        openPositions: [],
        dailyRealizedPnlUsd: 0,
        recentIntentSymbols: new Set(),
        recentlyRejectedSymbols: new Set()
      }
    );

    expect(strongest!.symbol).toBe("BTC-USD");
    expect(risk.status).toBe("approved");

    const orderRequest = buildOrderRequest(paperTradeIntentFixture);
    expect(orderRequest.idempotencyKey).toHaveLength(64);
  });
});
