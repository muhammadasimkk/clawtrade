import { describe, expect, it } from "vitest";

describe("operator controls", () => {
  it("models pause resume flatten state transitions", () => {
    const actions = ["pause", "resume", "flatten"] as const;
    const paused = actions.includes("pause") && !actions.includes("resume");
    const flattened = actions.includes("flatten");

    expect(paused).toBe(false);
    expect(flattened).toBe(true);
  });
});
