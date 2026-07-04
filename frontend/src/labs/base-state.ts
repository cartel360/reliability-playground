import type { LabSimulationState } from "@/types/lab";

/** Shared defaults for lab initial state */
export function createBaseState(
  nodeStates: LabSimulationState["nodeStates"],
  custom: Record<string, unknown> = {},
  metrics: LabSimulationState["metrics"] = {}
): LabSimulationState {
  return {
    status: "idle",
    patternEnabled: false,
    activeFailure: null,
    speed: 1,
    events: [],
    timeline: [],
    metrics,
    nodeStates,
    custom,
    activePackets: [],
    comparisonSnapshots: [],
  };
}
