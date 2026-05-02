import { loadEnv } from "@clawtrade/config";
import { Prisma, prisma } from "@clawtrade/db";

export async function recordOperatorAction(actor: string, action: string, payload: Record<string, unknown>) {
  const correlationId = `op-${Date.now()}`;
  await prisma.operatorAction.create({
    data: {
      actor,
      action,
      payload: payload as unknown as Prisma.InputJsonValue,
      correlationId
    }
  });

  await prisma.auditEvent.create({
    data: {
      actor,
      entityType: "OperatorAction",
      entityId: action,
      action,
      payload: payload as unknown as Prisma.InputJsonValue,
      correlationId
    }
  });

  return correlationId;
}

export async function currentMode() {
  const env = loadEnv();
  const latest = await prisma.operatorAction.findMany({
    orderBy: { createdAt: "desc" },
    take: 20
  });
  const paused = latest.some((action) => action.action === "pause") && !latest.some((action) => action.action === "resume");
  return {
    mode: env.liveTradingEnabled ? "live" : "paper",
    paused,
    killSwitch: env.killSwitchEnabled
  };
}
