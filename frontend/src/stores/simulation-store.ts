import { create } from "zustand";
import type {
  LabPlugin,
  LabSimulationState,
  SimulationEvent,
  NodeVisualState,
  MetricPoint,
  TimelineEntry,
  ActivePacket,
  ComparisonSnapshot,
  ComparisonMetric,
} from "@/types/lab";
import { generateId } from "@/lib/utils";
import { incrementLabAttempt, markLabComplete, syncProgressToBackend } from "@/lib/progress";

interface SimulationStore {
  plugin: LabPlugin | null;
  state: LabSimulationState | null;
  guidedStepIndex: number;
  quizAnswers: Record<string, number>;
  realMode: boolean;
  sessionId: string | null;

  setPlugin: (plugin: LabPlugin) => void;
  reset: () => void;
  setStatus: (status: LabSimulationState["status"]) => void;
  setSpeed: (speed: number) => void;
  setParameter: (key: string, value: unknown) => void;
  togglePattern: (pattern?: string) => void;
  injectFailure: (failure: string) => void;
  clearFailure: () => void;
  toggleRealMode: () => void;

  setGuidedStep: (index: number) => void;
  advanceGuidedStep: () => void;
  setQuizAnswer: (quizId: string, answerIndex: number) => void;

  emitEvent: (event: Omit<SimulationEvent, "id" | "timestamp">) => void;
  updateNode: (nodeId: string, nodeState: Partial<NodeVisualState>) => void;
  setCustom: (key: string, value: unknown) => void;
  patchState: (patch: Partial<LabSimulationState>) => void;
  emitPacket: (packet: Omit<ActivePacket, "id">) => void;
  clearPackets: () => void;
  saveComparisonSnapshot: (label: string) => void;
  createHelpers: () => import("@/types/lab").SimulationHelpers;

  executeAction: (actionId: string) => Promise<void>;
  runSimulation: () => Promise<void>;
}

function emptyLabState(): Omit<LabSimulationState, "status" | "patternEnabled" | "activeFailure" | "speed" | "events" | "timeline" | "metrics" | "nodeStates" | "custom"> {
  return { activePackets: [], comparisonSnapshots: [] };
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  plugin: null,
  state: null,
  guidedStepIndex: 0,
  quizAnswers: {},
  realMode: false,
  sessionId: null,

  setPlugin: (plugin) => {
    set({
      plugin,
      state: plugin.getInitialState(),
      guidedStepIndex: 0,
      quizAnswers: {},
      sessionId: null,
    });
  },

  reset: () => {
    const { plugin } = get();
    if (plugin) {
      set({
        state: plugin.getInitialState(),
        guidedStepIndex: 0,
        quizAnswers: {},
      });
    }
  },

  setStatus: (status) => {
    set((s) => ({ state: s.state ? { ...s.state, status } : null }));
  },

  setSpeed: (speed) => {
    set((s) => ({ state: s.state ? { ...s.state, speed } : null }));
  },

  setParameter: (key, value) => {
    set((s) => ({
      state: s.state
        ? { ...s.state, custom: { ...s.state.custom, [key]: value } }
        : null,
    }));
  },

  togglePattern: (pattern) => {
    const { plugin, state } = get();
    if (!plugin || !state) return;

    const enabled = !state.patternEnabled;
    const patch = enabled && plugin.enablePattern
      ? plugin.enablePattern(pattern ?? plugin.availablePatterns[0], state)
      : { patternEnabled: enabled };

    set((s) => ({
      state: s.state ? { ...s.state, ...patch, patternEnabled: enabled } : null,
    }));

    get().emitEvent({
      type: "pattern",
      message: enabled ? `Enabled: ${plugin.patternName}` : `Disabled: ${plugin.patternName}`,
      severity: enabled ? "success" : "info",
    });
  },

  injectFailure: (failure) => {
    const { plugin, state } = get();
    if (!plugin || !state) return;

    const patch = plugin.injectFailure?.(failure, state) ?? { activeFailure: failure };

    set((s) => ({
      state: s.state ? { ...s.state, ...patch, activeFailure: failure } : null,
    }));

    get().emitEvent({
      type: "failure",
      message: `Injected failure: ${failure.replace(/([A-Z])/g, " $1").trim()}`,
      severity: "warning",
    });
  },

  clearFailure: () => {
    set((s) => ({ state: s.state ? { ...s.state, activeFailure: null } : null }));
  },

  toggleRealMode: () => {
    set((s) => ({ realMode: !s.realMode }));
    get().emitEvent({
      type: "mode",
      message: get().realMode ? "Real mode enabled — syncing with backend" : "Simulation mode",
      severity: "info",
    });
  },

  setGuidedStep: (index) => set({ guidedStepIndex: index }),

  advanceGuidedStep: () => {
    const { plugin, guidedStepIndex } = get();
    const steps = plugin?.getGuidedSteps?.() ?? [];
    if (guidedStepIndex < steps.length - 1) {
      set({ guidedStepIndex: guidedStepIndex + 1 });
    }
  },

  setQuizAnswer: (quizId, answerIndex) => {
    set((s) => ({ quizAnswers: { ...s.quizAnswers, [quizId]: answerIndex } }));
  },

  emitEvent: (event) => {
    const fullEvent: SimulationEvent = {
      ...event,
      id: generateId(),
      timestamp: new Date(),
    };
    set((s) => ({
      state: s.state
        ? { ...s.state, events: [fullEvent, ...s.state.events].slice(0, 300) }
        : null,
    }));
  },

  updateNode: (nodeId, nodeState) => {
    set((s) => ({
      state: s.state
        ? {
            ...s.state,
            nodeStates: {
              ...s.state.nodeStates,
              [nodeId]: { ...s.state.nodeStates[nodeId], ...nodeState },
            },
          }
        : null,
    }));
  },

  setCustom: (key, value) => {
    set((s) => ({
      state: s.state
        ? { ...s.state, custom: { ...s.state.custom, [key]: value } }
        : null,
    }));
  },

  patchState: (patch) => {
    set((s) => ({ state: s.state ? { ...s.state, ...patch } : null }));
  },

  emitPacket: (packet) => {
    const full: ActivePacket = { ...packet, id: generateId() };
    set((s) => ({
      state: s.state
        ? { ...s.state, activePackets: [...s.state.activePackets, full] }
        : null,
    }));
    setTimeout(() => {
      set((s) => ({
        state: s.state
          ? { ...s.state, activePackets: s.state.activePackets.filter((p) => p.id !== full.id) }
          : null,
      }));
    }, 1200 / (get().state?.speed ?? 1));
  },

  clearPackets: () => {
    set((s) => ({ state: s.state ? { ...s.state, activePackets: [] } : null }));
  },

  saveComparisonSnapshot: (label) => {
    const { plugin, state } = get();
    if (!plugin || !state) return;

    const metrics = plugin.getComparisonMetrics(state);
    const success = metrics.every((m) => m.success !== false);

    const snapshot: ComparisonSnapshot = {
      id: generateId(),
      label,
      patternEnabled: state.patternEnabled,
      timestamp: new Date(),
      metrics,
      success,
    };

    set((s) => ({
      state: s.state
        ? { ...s.state, comparisonSnapshots: [...s.state.comparisonSnapshots, snapshot] }
        : null,
    }));
  },

  createHelpers: () => ({
    emit: get().emitEvent,
    updateNode: get().updateNode,
    setCustom: get().setCustom,
    getState: () => get().state!,
    emitPacket: get().emitPacket,
    clearPackets: get().clearPackets,
  }),

  executeAction: async (actionId) => {
    const { plugin, createHelpers, patchState, saveComparisonSnapshot, realMode } = get();
    if (!plugin) return;

    const state = get().state;
    if (!state) return;

    incrementLabAttempt(plugin.id);

    if (realMode) {
      try {
        const res = await fetch("/api/simulations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ labId: plugin.id }),
        });
        const data = await res.json();
        set({ sessionId: data.id });
      } catch { /* continue client-side */ }
    }

    patchState({ status: "running" });
    createHelpers().emit({
      type: "simulation",
      message: `Running: ${plugin.getActions().find((a) => a.id === actionId)?.label ?? actionId}`,
      severity: "info",
    });

    const helpers = createHelpers();
    const patch = await plugin.executeAction(actionId, get().state!, helpers);

    patchState({ ...patch, status: "completed" });
    saveComparisonSnapshot(state.patternEnabled ? "With pattern" : "Without pattern");

    // Auto-advance guided steps when complete
    const steps = plugin.getGuidedSteps?.() ?? [];
    const { guidedStepIndex } = get();
    const currentStep = steps[guidedStepIndex];
    if (currentStep?.isComplete?.(get().state!)) {
      get().advanceGuidedStep();
    }

    // Mark complete if pattern run succeeded
    const finalState = get().state;
    if (finalState?.patternEnabled && plugin.getComparisonMetrics(finalState).every((m) => m.success !== false)) {
      markLabComplete(plugin.id);
      syncProgressToBackend(plugin.id, true);
    }
  },

  runSimulation: async () => {
    const { plugin, executeAction } = get();
    if (!plugin) return;

    const actions = plugin.getActions();
    const actionId =
      plugin.primaryActionId ??
      actions.find((a) => a.variant !== "outline")?.id ??
      actions[0]?.id;

    if (!actionId) return;
    await executeAction(actionId);
  },
}));

const EMPTY_NODE_STATES: Record<string, NodeVisualState> = {};
const EMPTY_METRICS: Record<string, MetricPoint[]> = {};
const EMPTY_EVENTS: SimulationEvent[] = [];
const EMPTY_TIMELINE: TimelineEntry[] = [];

export function useNodeStates() {
  const nodeStates = useSimulationStore((s) => s.state?.nodeStates);
  return nodeStates ?? EMPTY_NODE_STATES;
}

export function useSimulationMetrics() {
  const metrics = useSimulationStore((s) => s.state?.metrics);
  return metrics ?? EMPTY_METRICS;
}

export function useSimulationEvents() {
  const events = useSimulationStore((s) => s.state?.events);
  return events ?? EMPTY_EVENTS;
}

export function useSimulationTimeline() {
  const timeline = useSimulationStore((s) => s.state?.timeline);
  return timeline ?? EMPTY_TIMELINE;
}

export function useComparisonSnapshots() {
  const snapshots = useSimulationStore((s) => s.state?.comparisonSnapshots);
  return snapshots ?? [];
}

export function useActivePackets() {
  const packets = useSimulationStore((s) => s.state?.activePackets);
  return packets ?? [];
}
