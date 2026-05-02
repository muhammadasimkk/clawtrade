# Architecture

Clawtrade is a TypeScript pnpm monorepo that separates bounded AI reasoning from deterministic trading control planes.

## Core Principles

- Postgres is the system of record for snapshots, signals, intents, decisions, orders, fills, positions, incidents, and audits.
- Redis is used for cache, locks, and event streams between ingest and signal processing.
- Temporal owns recurring checks, retries, timers, and escalations.
- LangGraph is isolated to `agent-runtime`, where agents produce validated summaries or `TradeIntent` proposals.
- `risk-engine` is mandatory between any producer and `execution-router`.
- `execution-router` is paper-first and idempotent; live mode requires explicit configuration.
