export type Side = "buy" | "sell";
export type TradingMode = "paper" | "live";
export type SignalType = "momentum_breakout" | "mean_reversion" | "volatility_filter";
export type RiskStatus = "approved" | "rejected";
export type OrderStatus = "pending" | "accepted" | "filled" | "cancelled" | "rejected";
export type IncidentSeverity = "low" | "medium" | "high" | "critical";
export type AgentName = "market-supervisor" | "entry-gate" | "exit-decider" | "incident-reconciler" | "learning-reflector";
export interface Candle {
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    timeframe: "1m";
    timestamp: string;
}
export interface OrderBookSummary {
    bestBid: number;
    bestAsk: number;
    spreadBps: number;
    imbalance: number;
}
export interface FundingRateSnapshot {
    rate: number;
    nextFundingAt: string;
}
export interface MarketSnapshotPayload {
    venue: string;
    symbol: string;
    ticker: number;
    candles: Candle[];
    orderBook: OrderBookSummary;
    fundingRate: FundingRateSnapshot;
    observedAt: string;
}
export interface SignalPayload {
    symbol: string;
    strategy: SignalType;
    score: number;
    confidence: number;
    rationale: string;
    marketSnapshotId: string;
    createdAt: string;
}
export interface TradeIntent {
    intentId: string;
    symbol: string;
    venue: string;
    side: Side;
    quantity: number;
    limitPrice?: number;
    leverage: number;
    signalId?: string;
    rationale: string;
    requestedMode: TradingMode;
    correlationId: string;
    createdAt: string;
}
export interface RiskDecision {
    intentId: string;
    status: RiskStatus;
    approvedQuantity: number;
    approvedMode: TradingMode;
    reasons: string[];
    correlationId: string;
    createdAt: string;
}
export interface OrderRequest {
    orderId: string;
    intentId: string;
    symbol: string;
    side: Side;
    quantity: number;
    limitPrice?: number;
    idempotencyKey: string;
    requestedAt: string;
}
export interface PositionSnapshot {
    symbol: string;
    quantity: number;
    entryPrice: number;
    markPrice: number;
    unrealizedPnl: number;
    mode: TradingMode;
    updatedAt: string;
}
export interface IncidentPayload {
    incidentId: string;
    severity: IncidentSeverity;
    category: "stale_order" | "orphan_position" | "drift" | "system" | "manual";
    summary: string;
    details: Record<string, unknown>;
    correlationId: string;
    createdAt: string;
}
export interface AgentDecisionPayload {
    agent: AgentName;
    action: "allow" | "deny" | "hold" | "summarize";
    summary: string;
    confidence: number;
    output: Record<string, unknown>;
    correlationId: string;
    createdAt: string;
}
export interface RankedOpportunity {
    signalId: string;
    symbol: string;
    score: number;
    confidence: number;
    strategy: SignalType;
}
export interface HealthResponse {
    status: "ok";
    service: string;
    timestamp: string;
}
