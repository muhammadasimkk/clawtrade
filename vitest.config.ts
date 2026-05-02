import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@clawtrade/config": path.resolve("packages/config/src/index.ts"),
      "@clawtrade/db": path.resolve("packages/db/src/index.ts"),
      "@clawtrade/logger": path.resolve("packages/logger/src/index.ts"),
      "@clawtrade/metrics": path.resolve("packages/metrics/src/index.ts"),
      "@clawtrade/risk-rules": path.resolve("packages/risk-rules/src/index.ts"),
      "@clawtrade/shared-types": path.resolve("packages/shared-types/src/index.ts"),
      "@clawtrade/test-fixtures": path.resolve("packages/test-fixtures/src/index.ts"),
      "@clawtrade/validation": path.resolve("packages/validation/src/index.ts"),
      "@clawtrade/venue-adapters": path.resolve("packages/venue-adapters/src/index.ts")
    }
  },
  test: {
    environment: "node",
    include: ["packages/**/*.test.ts", "apps/**/*.test.ts"]
  }
});
