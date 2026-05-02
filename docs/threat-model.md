# Threat Model

## Primary Risks

- Model hallucination leading to malformed intents
- Credential exposure through logs or prompt payloads
- Duplicate execution from retries or replayed events
- Operator misuse of pause, resume, or flatten controls
- Drift between persisted positions and execution state

## Mitigations

- Zod validation at every service boundary
- No LLM exchange access and no secret reads in agent policy
- Idempotency keys on every execution request
- Audit events for every decision and operator action
- Global kill switch and live-disabled default
- Paper-only execution adapter as the initial venue implementation
