import { PrismaClient } from "@prisma/client";

declare global {
  var __clawtradePrisma__: PrismaClient | undefined;
}

export const prisma =
  global.__clawtradePrisma__ ??
  new PrismaClient({
    log: ["error", "warn"]
  });

if (process.env.NODE_ENV !== "production") {
  global.__clawtradePrisma__ = prisma;
}

export * from "@prisma/client";
