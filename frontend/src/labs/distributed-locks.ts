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

const blogUrl = getBlogUrl("distributed-locks");

export const distributedLocksLab: LabPlugin = {
  id: "distributed-locks",
  slug: "distributed-locks",
  title: "Distributed Locks",
  category: "Reliability",
  description: "Prevent duplicate work when multiple servers run the same scheduled job.",
  problemStatement: "Four servers all execute a billing job at midnight. Without coordination, invoices are generated four times.",
  patternName: "Redis Distributed Lock",
  patternDescription: "Acquire an exclusive lock before running critical work. Only the lock holder proceeds.",
  availableFailures: ["RedisFailure", "CrashApplication", "ClockDrift"],
  availablePatterns: ["Redis Lock"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "run-job",

  getNodes: (): Node[] => [
    { id: "s1", type: "service", position: { x: 50, y: 80 }, data: { label: "Server 1", icon: "api" } },
    { id: "s2", type: "service", position: { x: 50, y: 180 }, data: { label: "Server 2", icon: "api" } },
    { id: "s3", type: "service", position: { x: 50, y: 280 }, data: { label: "Server 3", icon: "api" } },
    { id: "s4", type: "service", position: { x: 50, y: 380 }, data: { label: "Server 4", icon: "api" } },
    { id: "redis", type: "cache", position: { x: 350, y: 230 }, data: { label: "Redis Lock", icon: "redis" } },
    { id: "job", type: "worker", position: { x: 650, y: 230 }, data: { label: "Billing Job", icon: "worker" } },
  ],

  getEdges: (): Edge[] => [
    { id: "s1-r", source: "s1", target: "redis" },
    { id: "s2-r", source: "s2", target: "redis" },
    { id: "s3-r", source: "s3", target: "redis" },
    { id: "s4-r", source: "s4", target: "redis" },
    { id: "r-j", source: "redis", target: "job", animated: true },
  ],

  getInitialState: () =>
    createBaseState(
      {
        s1: { status: "idle" }, s2: { status: "idle" }, s3: { status: "idle" }, s4: { status: "idle" },
        redis: { status: "idle" },
        job: { status: "idle", label: "0 invoices" },
      },
      { invoices: 0, winner: null as string | null, serverCount: 4 },
      { invoices: [] }
    ),

  getParameters: () => [
    {
      id: "server-count",
      label: "Server instances",
      type: "range",
      min: 2,
      max: 8,
      step: 1,
      defaultValue: 4,
      customKey: "serverCount",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand the problem",
      instruction: "Multiple servers run the same cron job at midnight. Without coordination, work is duplicated.",
      action: "read",
    },
    {
      id: "run-broken",
      title: "Run without locks",
      instruction: "Click Run to trigger the billing job on all servers simultaneously.",
      action: "run",
      isComplete: (s) => (s.custom.invoices as number) > 1 && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "Why duplicates?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "lock-why",
      isComplete: (s) => (s.custom.invoices as number) > 0,
    },
    {
      id: "enable",
      title: "Enable Redis lock",
      instruction: "Turn on the Redis Distributed Lock so only one server runs the job.",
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
      title: "Run with lock",
      instruction: "Run again. Only one server should generate an invoice.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.invoices as number) === 1,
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
      id: "lock-why",
      question: "Why were duplicate invoices generated?",
      options: [
        "Redis was too slow",
        "Each server independently ran the job with no coordination",
        "The cron schedule was wrong",
        "The billing API rejected requests",
      ],
      correctIndex: 1,
      explanation: "Cron jobs on multiple instances have no built-in leader election. Each server triggers the job independently.",
    },
  ],

  getActions: () => [{ id: "run-job", label: "Run Scheduled Job", description: "All servers attempt billing" }],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const invoices = (state.custom.invoices as number) ?? 0;
    const winner = state.custom.winner as string | null;
    return [
      { label: "Invoices generated", before: invoices, after: invoices, success: invoices <= 1 },
      { label: "Duplicate jobs", before: Math.max(0, invoices - 1), after: Math.max(0, invoices - 1), success: invoices <= 1 },
      { label: "Lock winner", before: winner ?? "None", after: winner ?? "None" },
    ];
  },

  getLearningContent: (state): LabLearningContent => ({
    whatHappened: state.patternEnabled
      ? `Only ${state.custom.winner} ran the job. ${state.custom.invoices} invoice generated.`
      : `All servers ran the job. ${state.custom.invoices} duplicate invoices created.`,
    whyItHappened: "Cron jobs on multiple instances have no built-in coordination. Each server independently executes.",
    howToFix: "Use Redis SET NX EX or similar distributed lock. Only the lock holder executes; others skip or wait.",
    productionExamples: ["Scheduled report generation", "Nightly data aggregation", "Certificate renewal"],
    productionScenarios: [
      {
        title: "Midnight billing run",
        company: "SaaS",
        description: "Four app servers all fire the billing cron at 00:00 UTC — customers receive duplicate invoices without a distributed lock.",
      },
      {
        title: "Redlock pattern",
        company: "Redis",
        description: "Redis SET key NX EX provides atomic lock acquisition with TTL to prevent dead lock holders.",
      },
    ],
    commonMistakes: ["Lock without TTL (dead lock holder)", "Not using fencing tokens"],
    furtherReading: [{ title: "Distributed Locks in Production", url: blogUrl }],
  }),

  async executeAction(_actionId, state, helpers) {
    const { emit, updateNode, setCustom, emitPacket } = helpers;
    const speed = state.speed;
    const serverCount = Math.min(4, Math.max(2, (state.custom.serverCount as number) ?? 4));
    const servers = ["s1", "s2", "s3", "s4"].slice(0, serverCount);
    let invoices = 0;
    let winner: string | null = null;

    for (const s of servers) updateNode(s, { status: "active", pulse: true });
    emit({ type: "trigger", message: "Midnight — all servers trigger billing job", severity: "info" });
    await delay(400 / speed);

    if (state.patternEnabled) {
      for (const s of servers) {
        emitPacket({ sourceNode: s, targetNode: "redis", edgeId: `${s}-r`, label: "LOCK?" });
        emit({ type: "lock-attempt", message: `${s.toUpperCase()}: Attempting to acquire lock...`, sourceNode: s, targetNode: "redis", severity: "info" });
        await delay(150 / speed);
      }
      winner = "Server 1";
      updateNode("redis", { status: "locked", badge: "LOCK: s1" });
      emit({ type: "lock-acquired", message: "Server 1 acquired lock", sourceNode: "s1", targetNode: "redis", severity: "success" });
      updateNode("s1", { status: "success" });

      for (const s of servers.slice(1)) {
        emit({ type: "lock-denied", message: `${s.toUpperCase()}: Lock denied — skipping job`, sourceNode: s, severity: "warning" });
        updateNode(s, { status: "idle", badge: "SKIPPED" });
      }

      emitPacket({ sourceNode: "s1", targetNode: "job", edgeId: "r-j", label: "RUN" });
      emit({ type: "job", message: "Server 1 generates invoice", sourceNode: "s1", targetNode: "job", severity: "success" });
      invoices = 1;
    } else {
      for (const s of servers) {
        emitPacket({ sourceNode: s, targetNode: "job", edgeId: "r-j", label: "RUN" });
        emit({ type: "job", message: `${s.toUpperCase()}: Running billing job`, sourceNode: s, targetNode: "job", severity: "info" });
        invoices++;
        await delay(200 / speed);
      }
      updateNode("redis", { status: "idle" });
    }

    updateNode("job", { status: invoices > 1 ? "error" : "success", label: `${invoices} invoice${invoices !== 1 ? "s" : ""}` });
    setCustom("invoices", invoices);
    setCustom("winner", winner);

    return {
      custom: { invoices, winner, serverCount },
      metrics: { invoices: [{ time: 1, value: invoices, label: "Generated" }] },
      timeline: [{ id: "1", label: `${invoices} invoices`, timestamp: new Date(), status: invoices > 1 ? "failed" : "completed" }],
    };
  },

  enablePattern: () => ({ patternEnabled: true }),
};
