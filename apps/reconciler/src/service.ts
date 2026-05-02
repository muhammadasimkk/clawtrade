import { Prisma, prisma } from "@clawtrade/db";
import { reconciliationIncidentsTotal } from "@clawtrade/metrics";
import type { IncidentPayload } from "@clawtrade/shared-types";
import { incidentPayloadSchema } from "@clawtrade/validation";

export interface ReconciliationDrift {
  staleOrders: string[];
  orphanPositions: string[];
  driftedPositions: string[];
}

export async function detectDrift(): Promise<ReconciliationDrift> {
  const staleOrders = await prisma.order.findMany({
    where: {
      status: { in: ["pending", "accepted"] },
      createdAt: { lt: new Date(Date.now() - 5 * 60_000) }
    }
  });
  const positions = await prisma.position.findMany();
  const fills = await prisma.fill.findMany({ include: { order: true } });

  const filledSymbols = new Set(fills.map((fill) => fill.order.symbol));
  const orphanPositions = positions.filter((position) => !filledSymbols.has(position.symbolId));
  const driftedPositions = positions.filter(
    (position) => Math.abs(position.markPrice - position.entryPrice) / Math.max(position.entryPrice, 1) > 0.1
  );

  return {
    staleOrders: staleOrders.map((order) => order.id),
    orphanPositions: orphanPositions.map((position) => position.id),
    driftedPositions: driftedPositions.map((position) => position.id)
  };
}

export async function createIncident(payload: IncidentPayload) {
  const incident = incidentPayloadSchema.parse(payload);
  reconciliationIncidentsTotal.inc();
  return prisma.incident.create({
    data: {
      id: incident.incidentId,
      severity: incident.severity,
      category: incident.category,
      summary: incident.summary,
      details: incident.details as unknown as Prisma.InputJsonValue,
      correlationId: incident.correlationId,
      createdAt: new Date(incident.createdAt),
      auditEvents: {
        create: {
          actor: "reconciler",
          entityType: "Incident",
          entityId: incident.incidentId,
          action: "raised",
          payload: incident as unknown as Prisma.InputJsonValue,
          correlationId: incident.correlationId
        }
      }
    }
  });
}

export async function reconcileOnce() {
  const drift = await detectDrift();
  const incidents = [];

  if (drift.staleOrders.length > 0) {
    incidents.push(
      await createIncident({
        incidentId: `inc-stale-${Date.now()}`,
        severity: "medium",
        category: "stale_order",
        summary: "Stale orders detected during reconciliation.",
        details: { orderIds: drift.staleOrders },
        correlationId: `recon-${Date.now()}`,
        createdAt: new Date().toISOString()
      })
    );
  }

  if (drift.orphanPositions.length > 0) {
    incidents.push(
      await createIncident({
        incidentId: `inc-orphan-${Date.now()}`,
        severity: "high",
        category: "orphan_position",
        summary: "Orphan positions detected without backing fills.",
        details: { positionIds: drift.orphanPositions },
        correlationId: `recon-${Date.now()}`,
        createdAt: new Date().toISOString()
      })
    );
  }

  return { drift, incidents };
}
