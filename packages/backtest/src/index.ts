import type { SignalPayload } from "@clawtrade/shared-types";

export function rankSignalsForBacktest(signals: SignalPayload[]) {
  return [...signals].sort((a, b) => b.score - a.score);
}
