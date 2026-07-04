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

const blogUrl = getBlogUrl("cqrs");

export const cqrsLab: LabPlugin = {
  id: "cqrs",
  slug: "cqrs",
  title: "CQRS",
  category: "DistributedSystems",
  description: "Separate read and write models for optimized query performance.",
  problemStatement: "Complex joins on a single database make read queries slow under load.",
  patternName: "CQRS",
  patternDescription: "Write to an optimized command model. Project to a denormalized read model for fast queries.",
  availableFailures: ["HighLatency", "KillDatabase"],
  availablePatterns: ["CQRS with Projections"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "query",

  getNodes: (): Node[] => [
    { id: "api", type: "service", position: { x: 80, y: 200 }, data: { label: "API", icon: "api" } },
    { id: "write-db", type: "database", position: { x: 350, y: 100 }, data: { label: "Write Model", icon: "database" } },
    { id: "read-db", type: "database", position: { x: 350, y: 300 }, data: { label: "Read Model", icon: "database" } },
    { id: "projector", type: "worker", position: { x: 600, y: 200 }, data: { label: "Projector", icon: "worker" } },
  ],

  getEdges: (): Edge[] => [
    { id: "api-write", source: "api", target: "write-db", label: "Commands", animated: true },
    { id: "api-read", source: "api", target: "read-db", label: "Queries", animated: true },
    { id: "write-proj", source: "write-db", target: "projector" },
    { id: "proj-read", source: "projector", target: "read-db", animated: true },
  ],

  getInitialState: () =>
    createBaseState(
      {
        api: { status: "idle" },
        "write-db": { status: "idle" },
        "read-db": { status: "idle", label: "Read view" },
        projector: { status: "idle" },
      },
      { queryMs: 850, writes: 0, writeBatchSize: 1 },
      { queryTime: [{ time: 0, value: 850, label: "Before CQRS" }] }
    ),

  getParameters: () => [
    {
      id: "write-batch",
      label: "Orders to write before query",
      type: "range",
      min: 1,
      max: 10,
      step: 1,
      defaultValue: 1,
      customKey: "writeBatchSize",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand CQRS",
      instruction: "Reads and writes compete on the same schema. Complex joins slow dashboard queries.",
      action: "read",
    },
    {
      id: "run-broken",
      title: "Query without CQRS",
      instruction: "Run Query Dashboard without the pattern. Watch the slow join on the write model.",
      action: "run",
      isComplete: (s) => (s.custom.queryMs as number) >= 800 && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "Why so slow?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "cqrs-why",
      isComplete: (s) => (s.custom.queryMs as number) > 0,
    },
    {
      id: "enable",
      title: "Enable CQRS",
      instruction: "Turn on CQRS with Projections to route queries to a denormalized read model.",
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
      title: "Query with CQRS",
      instruction: "Write an order, then query the dashboard. Response time should drop dramatically.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.queryMs as number) < 100,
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
      id: "cqrs-why",
      question: "Why was the dashboard query slow?",
      options: [
        "The API was rate-limited",
        "Queries ran complex joins on the normalized write model",
        "The read database was offline",
        "Too many HTTP headers",
      ],
      correctIndex: 1,
      explanation: "Without CQRS, read queries hit the same normalized schema used for writes, requiring expensive joins under load.",
    },
  ],

  getActions: () => [
    { id: "write", label: "Write Order", description: "Create a new order" },
    { id: "query", label: "Query Dashboard", description: "Fetch order dashboard" },
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const queryMs = (state.custom.queryMs as number) ?? 850;
    const writes = (state.custom.writes as number) ?? 0;
    return [
      { label: "Query latency (ms)", before: queryMs, after: queryMs, success: queryMs < 100 },
      { label: "Write model used for reads", before: state.patternEnabled ? "No" : "Yes", after: state.patternEnabled ? "No" : "Yes" },
      { label: "Orders written", before: writes, after: writes },
    ];
  },

  getLearningContent: (state): LabLearningContent => ({
    whatHappened: state.patternEnabled
      ? `Dashboard query completed in ${state.custom.queryMs}ms using denormalized read model.`
      : `Dashboard query took ${state.custom.queryMs}ms with complex joins on single database.`,
    whyItHappened: "Read and write workloads compete on the same schema. Complex joins slow reads under write load.",
    howToFix: "Separate command (write) and query (read) models. Project writes to optimized read views asynchronously.",
    productionExamples: ["E-commerce product catalog", "Social media feeds", "Analytics dashboards"],
    productionScenarios: [
      {
        title: "Order dashboard",
        company: "E-commerce",
        description: "Admin dashboard queries a denormalized read view projected from order events instead of joining 5 normalized tables.",
      },
      {
        title: "Event sourcing + CQRS",
        company: "Domain-driven design",
        description: "Write side appends events; projectors build read models tailored for each query pattern.",
      },
    ],
    commonMistakes: ["Expecting immediate read consistency", "Over-complicating projections"],
    furtherReading: [{ title: "Building Scalable Backend Systems", url: blogUrl }],
  }),

  async executeAction(actionId, state, helpers) {
    const { emit, updateNode, setCustom, emitPacket } = helpers;
    const speed = state.speed;

    if (actionId === "write") {
      updateNode("api", { status: "active" });
      emit({ type: "command", message: "CreateOrder command received", sourceNode: "api", severity: "info" });
      emitPacket({ sourceNode: "api", targetNode: "write-db", edgeId: "api-write", label: "CMD" });
      updateNode("write-db", { status: "processing" });
      await delay(200 / speed);
      updateNode("write-db", { status: "success" });
      emit({ type: "write", message: "Order persisted to write model", sourceNode: "write-db", severity: "success" });

      if (state.patternEnabled) {
        emitPacket({ sourceNode: "write-db", targetNode: "projector", edgeId: "write-proj", label: "event" });
        emit({ type: "project", message: "Projector updating read model...", sourceNode: "projector", severity: "info" });
        updateNode("projector", { status: "processing" });
        await delay(300 / speed);
        emitPacket({ sourceNode: "projector", targetNode: "read-db", edgeId: "proj-read", label: "UPDATE" });
        updateNode("read-db", { status: "success", label: "Dashboard view updated" });
        updateNode("projector", { status: "success" });
      }

      updateNode("api", { status: "idle" });
      setCustom("writes", (state.custom.writes as number) + 1);
      return {};
    }

    updateNode("api", { status: "active" });
    emit({ type: "query", message: "GET /dashboard/orders", sourceNode: "api", severity: "info" });

    const queryMs = state.patternEnabled ? 45 : 850;
    const target = state.patternEnabled ? "read-db" : "write-db";
    const edgeId = state.patternEnabled ? "api-read" : "api-write";
    emitPacket({ sourceNode: "api", targetNode: target, edgeId, label: "QUERY" });
    updateNode(target, { status: "processing" });
    await delay(queryMs / speed / 10);

    if (!state.patternEnabled) {
      emit({ type: "slow-query", message: "Complex JOIN across 5 tables... 850ms", sourceNode: "write-db", severity: "warning" });
    } else {
      emit({ type: "fast-query", message: "Denormalized read — 45ms", sourceNode: "read-db", severity: "success" });
    }

    updateNode(target, { status: state.patternEnabled ? "success" : "processing", label: `${queryMs}ms` });
    updateNode("api", { status: "idle" });
    setCustom("queryMs", queryMs);

    return {
      custom: { queryMs },
      metrics: {
        queryTime: [
          { time: 0, value: 850, label: "Before" },
          { time: 1, value: queryMs, label: state.patternEnabled ? "After CQRS" : "Current" },
        ],
      },
    };
  },

  enablePattern: () => ({ patternEnabled: true }),
};
