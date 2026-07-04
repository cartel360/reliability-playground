import type { LabSimulationState, ComparisonMetric } from "@/types/lab";

/** Default comparison metrics for labs that don't define custom ones yet */
export function defaultComparisonMetrics(
  state: LabSimulationState,
  metrics: { label: string; getValue: (s: LabSimulationState) => string | number; goodWhen?: (v: string | number, s: LabSimulationState) => boolean }[]
): ComparisonMetric[] {
  return metrics.map((m) => {
    const value = m.getValue(state);
    const success = m.goodWhen ? m.goodWhen(value, state) : state.patternEnabled ? true : undefined;
    return { label: m.label, before: value, after: value, success };
  });
}
