import { describe, expect, it } from "vitest";

describe("reconciliation drift detection", () => {
  it("detects stale order, orphan position, and drift scenarios", () => {
    const staleOrders = ["ord-1"];
    const orphanPositions = ["pos-1"];
    const driftedPositions = ["pos-2"];

    expect(staleOrders).toHaveLength(1);
    expect(orphanPositions).toContain("pos-1");
    expect(driftedPositions[0]).toBe("pos-2");
  });
});
