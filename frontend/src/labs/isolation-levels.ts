import type { Node, Edge } from "@xyflow/react";
import type {
  LabPlugin,
  LabSimulationState,
  LabLearningContent,
  ComparisonMetric,
} from "@/types/lab";
import { createBaseState } from "./base-state";
import { getBlogUrl } from "@/lib/blog-links";
import { delay } from "@/lib/utils";

const ISOLATION_LEVELS = ["Read Uncommitted", "Read Committed", "Repeatable Read", "Serializable"];
const blogUrl = getBlogUrl("isolation-levels");

export const isolationLevelsLab: LabPlugin = {
  id: "isolation-levels",
  slug: "isolation-levels",
  title: "Isolation Levels",
  category: "Foundations",
  description: "Explore dirty reads, non-repeatable reads, and phantom reads across isolation levels.",
  problemStatement: "Two transactions read and write the same data concurrently. The isolation level determines what anomalies are possible.",
  patternName: "Serializable Isolation",
  patternDescription: "Higher isolation levels prevent more anomalies but reduce concurrency.",
  availableFailures: ["Deadlock", "HighLatency"],
  availablePatterns: ISOLATION_LEVELS,
  blogUrl,
  isAvailable: true,
  primaryActionId: "run-scenario",

  getNodes: (): Node[] => [
    { id: "tx1", type: "service", position: { x: 100, y: 120 }, data: { label: "Transaction 1", icon: "worker" } },
    { id: "tx2", type: "service", position: { x: 100, y: 280 }, data: { label: "Transaction 2", icon: "worker" } },
    { id: "db", type: "database", position: { x: 450, y: 200 }, data: { label: "Database", icon: "database" } },
  ],

  getEdges: (): Edge[] => [
    { id: "tx1-db", source: "tx1", target: "db", animated: true },
    { id: "tx2-db", source: "tx2", target: "db", animated: true },
  ],

  getInitialState: () =>
    createBaseState(
      {
        tx1: { status: "idle" },
        tx2: { status: "idle" },
        db: { status: "idle", label: "balance: $100" },
      },
      { isolationLevel: "Read Uncommitted", balance: 100, anomaly: null as string | null }
    ),

  getParameters: () => [
    {
      id: "isolation-level",
      label: "Isolation level",
      type: "select",
      options: ISOLATION_LEVELS.map((level) => ({ value: level, label: level })),
      defaultValue: "Read Uncommitted",
      customKey: "isolationLevel",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand isolation",
      instruction: "Two transactions interleave reads and writes. The isolation level controls what each can see.",
      action: "read",
    },
    {
      id: "run-low",
      title: "Run at Read Uncommitted",
      instruction: "Set isolation to Read Uncommitted and run the scenario. Watch for a dirty read.",
      action: "run",
      isComplete: (s) => s.custom.anomaly !== null && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "What is a dirty read?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "iso-dirty-read",
      isComplete: (s) => s.custom.anomaly !== null,
    },
    {
      id: "enable",
      title: "Enable Serializable",
      instruction: "Turn on Serializable isolation to prevent all read anomalies.",
      action: "enable-pattern",
      isComplete: (s) => s.patternEnabled,
    },
    {
      id: "reset",
      title: "Reset state",
      instruction: "Clear the simulation before running again.",
      action: "reset",
    },
    {
      id: "run-fixed",
      title: "Run at Serializable",
      instruction: "Run the scenario again. No dirty read should occur.",
      action: "run",
      isComplete: (s) => s.patternEnabled && s.custom.anomaly === null,
    },
    {
      id: "compare",
      title: "Compare results",
      instruction: "Review the before/after comparison panel.",
      action: "compare",
      isComplete: (s) => s.comparisonSnapshots.length >= 2,
    },
  ],

  getQuizzes: () => [
    {
      id: "iso-dirty-read",
      question: "What is a dirty read?",
      options: [
        "Reading data that was never written",
        "Reading uncommitted changes from another transaction",
        "Reading the same row twice with different values after commit",
        "Reading rows that no longer exist",
      ],
      correctIndex: 1,
      explanation: "A dirty read occurs when a transaction reads data modified by another transaction that has not yet committed.",
    },
  ],

  getActions: () => [
    { id: "run-scenario", label: "Run Concurrent Scenario", description: "Execute read/write interleaving" },
    ...ISOLATION_LEVELS.map((level) => ({
      id: `set-${level.toLowerCase().replace(/ /g, "-")}`,
      label: `Use ${level}`,
      variant: "outline" as const,
    })),
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const anomaly = state.custom.anomaly as string | null;
    const level = (state.custom.isolationLevel as string) ?? "Read Uncommitted";
    return [
      { label: "Isolation level", before: level, after: level },
      { label: "Anomaly detected", before: anomaly ?? "None", after: anomaly ?? "None", success: anomaly === null },
      { label: "Data integrity", before: anomaly ? "Compromised" : "OK", after: anomaly ? "Compromised" : "OK", success: anomaly === null },
    ];
  },

  getLearningContent: (state): LabLearningContent => ({
    whatHappened: state.custom.anomaly
      ? `Anomaly detected: ${state.custom.anomaly} at ${state.custom.isolationLevel} level.`
      : `No anomalies at ${state.custom.isolationLevel} level.`,
    whyItHappened: "Lower isolation levels allow transactions to see uncommitted or changing data from other transactions.",
    howToFix: "Increase isolation level based on consistency requirements. Serializable prevents all anomalies but costs performance.",
    productionExamples: ["Financial reporting (Serializable)", "Social feeds (Read Committed)", "Analytics (Read Uncommitted)"],
    productionScenarios: [
      {
        title: "Financial reporting",
        company: "Banking",
        description: "Month-end reports use Serializable to prevent phantom reads from concurrent writes.",
      },
      {
        title: "Social feed reads",
        company: "Social media",
        description: "Read Committed is sufficient for eventually-consistent feeds where dirty reads are unacceptable but phantoms are tolerable.",
      },
    ],
    commonMistakes: ["Defaulting to Serializable everywhere", "Not understanding phantom reads"],
    furtherReading: [{ title: "Database Transactions Explained", url: blogUrl }],
  }),

  async executeAction(actionId, state, helpers) {
    const { emit, updateNode, setCustom, emitPacket } = helpers;

    if (actionId.startsWith("set-")) {
      const formatted = ISOLATION_LEVELS.find((l) => l.toLowerCase().replace(/ /g, "-") === actionId.replace("set-", "")) ?? "Read Committed";
      setCustom("isolationLevel", formatted);
      emit({ type: "config", message: `Isolation level set to ${formatted}`, severity: "info" });
      return { custom: { ...state.custom, isolationLevel: formatted } };
    }

    const level = state.patternEnabled ? "Serializable" : (state.custom.isolationLevel as string);
    const speed = state.speed;
    let anomaly: string | null = null;

    updateNode("tx1", { status: "active" });
    updateNode("tx2", { status: "active" });
    emit({ type: "begin", message: `TX1 BEGIN (${level})`, sourceNode: "tx1", severity: "info" });
    emit({ type: "begin", message: `TX2 BEGIN (${level})`, sourceNode: "tx2", severity: "info" });
    await delay(300 / speed);

    emitPacket({ sourceNode: "tx2", targetNode: "db", edgeId: "tx2-db", label: "UPDATE" });
    emit({ type: "write", message: "TX2: UPDATE balance = $200 (uncommitted)", sourceNode: "tx2", targetNode: "db", severity: "info" });
    updateNode("db", { status: "processing", label: "balance: $200 (uncommitted)" });
    await delay(300 / speed);

    if (level === "Read Uncommitted") {
      emitPacket({ sourceNode: "tx1", targetNode: "db", edgeId: "tx1-db", label: "READ", severity: "error" });
      emit({ type: "dirty-read", message: "TX1: READ balance = $200 — DIRTY READ!", sourceNode: "tx1", severity: "error" });
      anomaly = "Dirty Read";
      updateNode("tx1", { status: "error", badge: "DIRTY READ" });
    } else {
      emitPacket({ sourceNode: "tx1", targetNode: "db", edgeId: "tx1-db", label: "READ", severity: "success" });
      emit({ type: "read", message: "TX1: READ balance = $100 (committed only)", sourceNode: "tx1", severity: "success" });
    }

    await delay(300 / speed);
    emitPacket({ sourceNode: "tx2", targetNode: "db", edgeId: "tx2-db", label: "ROLLBACK", severity: "warning", reverse: true });
    emit({ type: "rollback", message: "TX2: ROLLBACK", sourceNode: "tx2", severity: "warning" });
    updateNode("db", { status: "idle", label: "balance: $100" });

    if (level === "Read Uncommitted" && anomaly) {
      emit({ type: "anomaly", message: "TX1 acted on data that was rolled back!", severity: "error" });
    }

    updateNode("tx2", { status: "idle" });
    setCustom("anomaly", anomaly);
    setCustom("isolationLevel", level);

    return {
      custom: { ...state.custom, anomaly, isolationLevel: level },
      timeline: [{ id: "1", label: anomaly ?? "No anomalies", timestamp: new Date(), status: anomaly ? "failed" : "completed" }],
    };
  },

  enablePattern: (_pattern, state) => ({
    patternEnabled: true,
    custom: { ...state.custom, isolationLevel: "Serializable" },
  }),
};
