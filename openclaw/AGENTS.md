# Clawtrade Agents

Clawtrade agents are bounded decision helpers. They never place orders, access exchanges, or bypass deterministic controls.

## Operating Rules

- LLM outputs must be strict JSON and validated with Zod before use.
- Agents may summarize, rank, explain, or triage.
- Agents may emit only normalized `TradeIntent` proposals or `Incident` summaries.
- Risk approval is mandatory before execution.
- Human checkpoints are required for escalation-sensitive incident handling.
