import crypto from "node:crypto";
import { loadEnv } from "@clawtrade/config";
import { Prisma, prisma } from "@clawtrade/db";
import { ordersFailedTotal, ordersSubmittedTotal } from "@clawtrade/metrics";
import type { OrderRequest, RiskDecision, TradeIntent } from "@clawtrade/shared-types";
import { orderRequestSchema } from "@clawtrade/validation";
import { MockExecutionAdapter } from "@clawtrade/venue-adapters";

const executionAdapter = new MockExecutionAdapter();

export function makeIdempotencyKey(intent: TradeIntent) {
  return crypto
    .createHash("sha256")
    .update(`${intent.intentId}:${intent.symbol}:${intent.side}:${intent.quantity}:${intent.limitPrice ?? "market"}`)
    .digest("hex");
}

export function buildOrderRequest(intent: TradeIntent): OrderRequest {
  return orderRequestSchema.parse({
    orderId: `ord-${intent.intentId}`,
    intentId: intent.intentId,
    symbol: intent.symbol,
    side: intent.side,
    quantity: intent.quantity,
    limitPrice: intent.limitPrice,
    idempotencyKey: makeIdempotencyKey(intent),
    requestedAt: new Date().toISOString()
  });
}

export async function routeOrder(intent: TradeIntent, decision: RiskDecision) {
  const env = loadEnv();
  if (decision.status !== "approved") {
    throw new Error("risk decision must be approved before execution");
  }

  if (decision.approvedMode === "live" && !env.liveTradingEnabled) {
    throw new Error("live trading not enabled");
  }

  const venue = await prisma.venue.upsert({
    where: { name: intent.venue },
    update: { isPaper: decision.approvedMode === "paper" },
    create: { name: intent.venue, isPaper: decision.approvedMode === "paper" }
  });

  const orderRequest = buildOrderRequest(intent);
  const existing = await prisma.order.findUnique({ where: { idempotencyKey: orderRequest.idempotencyKey } });
  if (existing) {
    return existing;
  }

  try {
    const placed = await executionAdapter.placeOrder(orderRequest);
    ordersSubmittedTotal.inc();

    const order = await prisma.order.create({
      data: {
        id: orderRequest.orderId,
        venueId: venue.id,
        intentId: intent.intentId,
        symbol: orderRequest.symbol,
        side: orderRequest.side,
        quantity: orderRequest.quantity,
        limitPrice: orderRequest.limitPrice,
        idempotencyKey: orderRequest.idempotencyKey,
        status: placed.status === "accepted" ? "accepted" : "rejected",
        externalOrderId: placed.externalOrderId,
        createdAt: new Date(orderRequest.requestedAt),
        auditEvents: {
          create: {
            actor: "execution-router",
            entityType: "Order",
            entityId: orderRequest.orderId,
            action: "submitted",
            payload: orderRequest as unknown as Prisma.InputJsonValue,
            correlationId: intent.correlationId
          }
        }
      }
    });

    if (placed.status === "accepted") {
      await prisma.fill.create({
        data: {
          orderId: order.id,
          quantity: order.quantity,
          price: order.limitPrice ?? 100,
          filledAt: new Date()
        }
      });

      const [baseAsset, quoteAsset] = order.symbol.split("-");
      const symbol = await prisma.symbol.upsert({
        where: { venueId_ticker: { venueId: venue.id, ticker: order.symbol } },
        update: {},
        create: {
          venueId: venue.id,
          ticker: order.symbol,
          baseAsset: baseAsset ?? order.symbol,
          quoteAsset: quoteAsset ?? "USD"
        }
      });

      await prisma.position.upsert({
        where: { symbolId_mode: { symbolId: symbol.id, mode: decision.approvedMode } },
        update: {
          quantity: { increment: intent.side === "buy" ? order.quantity : -order.quantity },
          markPrice: order.limitPrice ?? 100,
          unrealizedPnl: 0,
          updatedAt: new Date()
        },
        create: {
          symbolId: symbol.id,
          mode: decision.approvedMode,
          quantity: intent.side === "buy" ? order.quantity : -order.quantity,
          entryPrice: order.limitPrice ?? 100,
          markPrice: order.limitPrice ?? 100,
          unrealizedPnl: 0,
          updatedAt: new Date(),
          auditEvents: {
            create: {
              actor: "execution-router",
              entityType: "Position",
              entityId: symbol.id,
              action: "updated",
              payload: { intentId: intent.intentId, quantity: order.quantity } as unknown as Prisma.InputJsonValue,
              correlationId: intent.correlationId
            }
          }
        }
      });
    }

    return order;
  } catch (error) {
    ordersFailedTotal.inc();
    throw error;
  }
}

export async function cancelOrder(orderId: string, correlationId: string) {
  await executionAdapter.cancelOrder(orderId);
  return prisma.order.update({
    where: { id: orderId },
    data: {
      status: "cancelled",
      auditEvents: {
        create: {
          actor: "execution-router",
          entityType: "Order",
          entityId: orderId,
          action: "cancelled",
          payload: { orderId } as unknown as Prisma.InputJsonValue,
          correlationId
        }
      }
    }
  });
}

export async function replaceOrder(intent: TradeIntent, _decision: RiskDecision) {
  const request = buildOrderRequest(intent);
  const placed = await executionAdapter.replaceOrder(request);
  return prisma.order.update({
    where: { id: request.orderId },
    data: {
      limitPrice: request.limitPrice,
      externalOrderId: placed.externalOrderId,
      status: placed.status === "accepted" ? "accepted" : "rejected"
    }
  });
}
