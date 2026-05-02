import type { PositionSnapshot, TradeIntent } from "@clawtrade/shared-types";

export interface RiskPolicy {
  maxRiskPerTradeUsd: number;
  maxDailyLossUsd: number;
  maxOpenPositions: number;
  leverageCap: number;
  symbolCooldownMinutes: number;
  enableLiveTrading: boolean;
  globalKillSwitch: boolean;
}

export interface RiskContext {
  price: number;
  openPositions: PositionSnapshot[];
  dailyRealizedPnlUsd: number;
  recentIntentSymbols: Set<string>;
  recentlyRejectedSymbols: Set<string>;
}

export function evaluateRisk(intent: TradeIntent, policy: RiskPolicy, context: RiskContext) {
  const reasons: string[] = [];
  const notional = (intent.limitPrice ?? context.price) * intent.quantity;
  const tradeRisk = notional / Math.max(intent.leverage, 1);

  if (tradeRisk > policy.maxRiskPerTradeUsd) {
    reasons.push("max risk per trade exceeded");
  }

  if (context.dailyRealizedPnlUsd <= -Math.abs(policy.maxDailyLossUsd)) {
    reasons.push("max daily loss reached");
  }

  if (context.openPositions.length >= policy.maxOpenPositions) {
    reasons.push("max open positions reached");
  }

  if (intent.leverage > policy.leverageCap) {
    reasons.push("leverage cap exceeded");
  }

  if (context.recentIntentSymbols.has(intent.symbol)) {
    reasons.push("duplicate intent detected");
  }

  if (context.recentlyRejectedSymbols.has(intent.symbol)) {
    reasons.push("symbol cooldown active");
  }

  if (intent.requestedMode === "live" && !policy.enableLiveTrading) {
    reasons.push("live mode disabled");
  }

  if (policy.globalKillSwitch) {
    reasons.push("global kill switch enabled");
  }

  return {
    status: reasons.length === 0 ? "approved" : "rejected",
    reasons,
    approvedQuantity: reasons.length === 0 ? intent.quantity : 0
  } as const;
}
