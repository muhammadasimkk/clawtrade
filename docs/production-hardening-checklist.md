# Production Hardening Checklist

- Enforce mTLS or private networking between internal services.
- Replace mocked venue adapters with signed exchange clients isolated to `execution-router`.
- Add Prisma migrations and backup/restore drills.
- Move operator auth to SSO or OIDC with RBAC.
- Add Redis consumer groups and dead-letter handling.
- Add circuit breakers and rate limits around provider adapters.
- Wire Sentry DSNs and alert routing.
- Encrypt secrets in a managed secret store.
- Add deployment-time policy that rejects `ENABLE_LIVE_TRADING=true` without approval.
- Add chaos tests for Temporal retries and reconciliation drift.
