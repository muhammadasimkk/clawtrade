# Runbooks

## Pause Trading

1. Call `POST /pause` on `operator-api`.
2. Confirm the action was written to `OperatorAction` and `AuditEvent`.
3. Verify no new paper orders are accepted during the pause window.

## Flatten Exposure

1. Call `POST /flatten`.
2. Confirm the action is audited.
3. Review open positions, fills, and incidents before resuming.

## Incident Escalation

1. Inspect `Incident` and latest `AuditEvent`.
2. Review `incident-reconciler` summary output.
3. Escalate through Temporal timeout workflow if unresolved.
