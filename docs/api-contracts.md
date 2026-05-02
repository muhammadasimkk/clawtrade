# API Contracts

## Operator API

- `GET /health`
- `GET /mode`
- `POST /pause`
- `POST /resume`
- `POST /flatten`
- `GET /orders`
- `GET /positions`
- `GET /signals`
- `GET /incidents`

## Internal Service Contracts

- `market-ingestor`: `POST /internal/ingest/:symbol`
- `signal-engine`: `POST /internal/process/:snapshotId`, `GET /internal/opportunities`
- `risk-engine`: `POST /internal/assess`
- `execution-router`: `POST /internal/orders`, `POST /internal/orders/:orderId/cancel`, `POST /internal/orders/replace`
- `reconciler`: `POST /internal/reconcile`
- `agent-runtime`: `POST /internal/agents/:agent`
