# Event Flows

## Market to Order

1. `market-ingestor` normalizes mocked venue data and writes `MarketSnapshot`.
2. Snapshot events are published to Redis stream `market:snapshots`.
3. `signal-engine` consumes the stream, computes deterministic strategies, and persists `Signal`.
4. `agent-runtime` may rank or summarize signals and emit a validated `TradeIntent`.
5. `risk-engine` accepts only `TradeIntent`, evaluates policy, and persists `RiskDecision`.
6. `execution-router` accepts only approved intents and creates idempotent paper orders.

## Reconciliation

1. `reconciler` compares desired state against orders, fills, and positions.
2. Safe auto-heal remains limited; higher-risk drift raises `Incident`.
3. `incident-reconciler` may summarize the incident, but remediation remains operator-controlled.
