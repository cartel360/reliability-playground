"use client";

import { create } from "zustand";
import type { Node, Edge } from "@xyflow/react";
import type { NodeVisualState } from "@/types/lab";
import type { ExplorerLog, ExplorerInsight, ExplorerPattern } from "@/lib/explorer-simulator";
import { generateId } from "@/lib/utils";

const STORAGE_KEY = "reliability-explorer-architecture";

function readSavedFromStorage(): SavedArchitecture[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedArchitecture[]) : [];
  } catch {
    return [];
  }
}

export interface SavedArchitecture {
  name: string;
  nodes: Node[];
  edges: Edge[];
  savedAt: string;
}

interface ExplorerStore {
  failedNodes: Set<string>;
  enabledPatterns: Set<ExplorerPattern>;
  nodeStates: Record<string, NodeVisualState>;
  activeEdges: Set<string>;
  logs: ExplorerLog[];
  insights: ExplorerInsight[];
  simulating: boolean;
  speed: number;
  selectedNodeId: string | null;
  savedArchitectures: SavedArchitecture[];

  toggleFailedNode: (nodeId: string) => void;
  clearFailures: () => void;
  togglePattern: (pattern: ExplorerPattern) => void;
  setNodeState: (nodeId: string, state: Partial<NodeVisualState>) => void;
  resetVisuals: (nodeIds: string[]) => void;
  addLog: (log: Omit<ExplorerLog, "id" | "timestamp">) => void;
  clearLogs: () => void;
  setEdgeActive: (edgeId: string, active: boolean) => void;
  setSimulating: (v: boolean) => void;
  setSpeed: (speed: number) => void;
  setSelectedNode: (id: string | null) => void;
  setInsights: (insights: ExplorerInsight[]) => void;

  saveArchitecture: (name: string, nodes: Node[], edges: Edge[]) => void;
  loadSaved: () => SavedArchitecture | null;
}

export const useExplorerStore = create<ExplorerStore>((set, get) => ({
  failedNodes: new Set(),
  enabledPatterns: new Set(),
  nodeStates: {},
  activeEdges: new Set(),
  logs: [],
  insights: [],
  simulating: false,
  speed: 1,
  selectedNodeId: null,
  savedArchitectures: readSavedFromStorage(),

  toggleFailedNode: (nodeId) => {
    set((s) => {
      const failedNodes = new Set(s.failedNodes);
      if (failedNodes.has(nodeId)) failedNodes.delete(nodeId);
      else failedNodes.add(nodeId);
      return { failedNodes };
    });
  },

  clearFailures: () => set({ failedNodes: new Set() }),

  togglePattern: (pattern) => {
    const enabling = !get().enabledPatterns.has(pattern);
    set((s) => {
      const enabledPatterns = new Set(s.enabledPatterns);
      if (enabling) enabledPatterns.add(pattern);
      else enabledPatterns.delete(pattern);
      return { enabledPatterns };
    });
    get().addLog({
      message: enabling ? `Enabled pattern: ${pattern}` : `Disabled pattern: ${pattern}`,
      severity: "info",
    });
  },

  setNodeState: (nodeId, state) => {
    set((s) => ({
      nodeStates: {
        ...s.nodeStates,
        [nodeId]: { ...s.nodeStates[nodeId], ...state },
      },
    }));
  },

  resetVisuals: (nodeIds) => {
    const nodeStates: Record<string, NodeVisualState> = {};
    for (const id of nodeIds) nodeStates[id] = { status: "idle" };
    set({ nodeStates, activeEdges: new Set(), insights: [] });
  },

  addLog: (log) => {
    set((s) => ({
      logs: [
        { ...log, id: generateId(), timestamp: new Date() },
        ...s.logs,
      ].slice(0, 100),
    }));
  },

  clearLogs: () => set({ logs: [], insights: [] }),

  setEdgeActive: (edgeId, active) => {
    set((s) => {
      const activeEdges = new Set(s.activeEdges);
      if (active) activeEdges.add(edgeId);
      else activeEdges.delete(edgeId);
      return { activeEdges };
    });
  },

  setSimulating: (simulating) => set({ simulating }),
  setSpeed: (speed) => set({ speed }),
  setSelectedNode: (selectedNodeId) => set({ selectedNodeId }),
  setInsights: (insights) => set({ insights }),

  saveArchitecture: (name, nodes, edges) => {
    const saved: SavedArchitecture = {
      name,
      nodes,
      edges,
      savedAt: new Date().toISOString(),
    };
    const list = get().savedArchitectures.filter((s) => s.name !== name);
    list.unshift(saved);
    const next = list.slice(0, 10);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    set({ savedArchitectures: next });
  },

  loadSaved: () => get().savedArchitectures[0] ?? null,
}));

export const EXPLORER_PATTERNS: { id: ExplorerPattern; label: string; description: string; labSlug?: string }[] = [
  { id: "outbox", label: "Transactional Outbox", description: "Atomically save events with data; publish when broker recovers", labSlug: "outbox-pattern" },
  { id: "circuit-breaker", label: "Circuit Breaker", description: "Fail fast when downstream is unhealthy", labSlug: "circuit-breakers" },
  { id: "idempotency", label: "Idempotency Key", description: "Deduplicate retries at the API layer", labSlug: "idempotency" },
  { id: "distributed-lock", label: "Distributed Lock", description: "Exclusive execution for workers/cron jobs", labSlug: "distributed-locks" },
  { id: "retry-policy", label: "Retry Policy", description: "Backoff and retry on transient failures" },
];

export const EXPLORER_FAILURES = [
  { id: "kill-kafka", label: "Kafka Down", match: (label: string) => label.toLowerCase().includes("kafka") },
  { id: "kill-db", label: "Database Down", match: (label: string) => label.toLowerCase().includes("db") || label.toLowerCase().includes("database") },
  { id: "kill-api", label: "API Down", match: (label: string) => label.toLowerCase().includes("api") && !label.toLowerCase().includes("order") },
  { id: "high-latency", label: "High Latency", match: () => false },
];
