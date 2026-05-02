# Clawtrade

Clawtrade is a paper-first AI-assisted trading platform monorepo. LLMs are limited to bounded reasoning, summaries, ranking, and incident triage. Deterministic services own ingestion, signals, risk, execution, and reconciliation. Postgres is the source of truth.

## Local startup

1. Copy `.env.example` values into local `.env` files as needed.
2. Run `pnpm install`.
3. Run `pnpm prisma:generate`.
4. Start infra and apps with `docker compose up --build`.
5. Open the dashboard at `http://localhost:4008`.

## Key guarantees

- Live trading disabled by default
- Execution is idempotent
- Risk cannot be bypassed
- Every decision produces an audit trail
