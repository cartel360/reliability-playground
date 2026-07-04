import type { Node, Edge } from "@xyflow/react";
import type {
  LabPlugin,
  LabSimulationState,
  LabLearningContent,
  ComparisonMetric,
  SimulationHelpers,
} from "@/types/lab";
import { createBaseState } from "./base-state";
import { getBlogUrl } from "@/lib/blog-links";
import { delay, generateId } from "@/lib/utils";

const blogUrl = getBlogUrl("idempotency");

export const idempotencyLab: LabPlugin = {
  id: "idempotency",
  slug: "idempotency",
  title: "Idempotency",
  category: "Foundations",
  description: "Learn how duplicate requests cause double processing and how idempotency keys prevent it.",
  problemStatement: "A payment API receives the same charge request multiple times due to client retries. Without protection, each retry creates a new payment.",
  patternName: "Idempotency Key",
  patternDescription: "Store a unique key per logical operation. If the same key arrives again, return the original result instead of reprocessing.",
  availableFailures: ["DuplicateMessages", "HighLatency", "LoseNetwork"],
  availablePatterns: ["Idempotency Key"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "retry",

  getNodes: (): Node[] => [
    { id: "client", type: "service", position: { x: 50, y: 200 }, data: { label: "Client", icon: "client" } },
    { id: "api", type: "service", position: { x: 350, y: 200 }, data: { label: "Payment API", icon: "api" } },
    { id: "db", type: "database", position: { x: 650, y: 200 }, data: { label: "Database", icon: "database" } },
  ],

  getEdges: (): Edge[] => [
    { id: "c-api", source: "client", target: "api", type: "animated", animated: true, label: "POST /pay" },
    { id: "api-db", source: "api", target: "db", type: "animated", animated: true, label: "INSERT" },
  ],

  getInitialState: () =>
    createBaseState(
      {
        client: { status: "idle" },
        api: { status: "idle" },
        db: { status: "idle", label: "0 payments" },
      },
      { paymentCount: 0, requestCount: 0, retryCount: 5, idempotencyKey: "pay-order-123" }
    ),

  getParameters: () => [
    {
      id: "retry-count",
      label: "Retry attempts",
      type: "range",
      min: 1,
      max: 10,
      step: 1,
      defaultValue: 5,
      customKey: "retryCount",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand the problem",
      instruction: "Clients retry on timeout. Each retry can create a duplicate payment if the API isn't idempotent.",
      action: "read",
    },
    {
      id: "run-broken",
      title: "Run without protection",
      instruction: "Click Run to simulate multiple retries. Watch requests travel Client → API → Database.",
      action: "run",
      isComplete: (s) => (s.custom.requestCount as number) > 0 && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "What went wrong?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "idempotency-why",
      isComplete: (s) => (s.custom.requestCount as number) > 0,
    },
    {
      id: "enable",
      title: "Enable idempotency",
      instruction: "Turn on the Idempotency Key pattern so duplicate keys return the cached response.",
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
      title: "Run with protection",
      instruction: "Run again with the same retries. Only one payment should succeed.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.paymentCount as number) === 1 && (s.custom.requestCount as number) > 1,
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
      id: "idempotency-why",
      question: "Why did multiple payments succeed?",
      options: [
        "The database was too slow",
        "Each retry was treated as a new operation without deduplication",
        "The API crashed mid-request",
        "The client used different HTTP methods",
      ],
      correctIndex: 1,
      explanation: "Without an idempotency key, the server cannot tell a retry from a new request. Each retry executes the payment again.",
    },
  ],

  getActions: () => [
    { id: "send-payment", label: "Send Payment", description: "Send a single payment request" },
    { id: "retry", label: "Retry N×", description: "Simulate retry attempts", variant: "destructive" },
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const requests = (state.custom.requestCount as number) ?? 0;
    const payments = (state.custom.paymentCount as number) ?? 0;
    return [
      {
        label: "Requests sent",
        before: requests,
        after: requests,
      },
      {
        label: "Payments processed",
        before: state.patternEnabled ? payments : payments,
        after: payments,
        success: state.patternEnabled ? payments <= 1 : undefined,
      },
      {
        label: "Duplicates blocked",
        before: 0,
        after: Math.max(0, requests - payments),
        success: state.patternEnabled ? requests - payments === requests - 1 : undefined,
      },
    ];
  },

  getLearningContent: (state): LabLearningContent => {
    const requestCount = state.custom.requestCount as number | undefined;
    const paymentCount = state.custom.paymentCount as number | undefined;
    return {
      whatHappened: state.patternEnabled
        ? `${requestCount} requests arrived but only ${paymentCount} payment was processed.`
        : `${requestCount ?? 0} requests created ${paymentCount ?? 0} payments.`,
      whyItHappened: "Network timeouts cause clients to retry. Without idempotency, the server cannot distinguish a retry from a new request.",
      howToFix: "Assign a unique idempotency key per logical operation. Store processed keys and return the original response for duplicates.",
      productionExamples: [
        "Stripe Idempotency-Key header on payment APIs",
        "PayPal merchant reference IDs for deduplication",
      ],
      productionScenarios: [
        {
          title: "Double charge on timeout",
          company: "E-commerce",
          description: "Customer clicks Pay, network times out, app retries — customer charged twice without idempotency keys.",
        },
        {
          title: "Stripe's approach",
          company: "Stripe",
          description: "Clients send Idempotency-Key header; Stripe returns the original response for duplicate keys within 24 hours.",
        },
      ],
      commonMistakes: [
        "Using timestamps as idempotency keys",
        "Generating a new key on each client retry",
        "Not storing keys long enough for retry windows",
      ],
      furtherReading: [
        { title: "Idempotency Explained", url: blogUrl },
        { title: "Stripe Idempotent Requests", url: "https://stripe.com/docs/api/idempotent_requests" },
      ],
    };
  },

  async executeAction(actionId, state, helpers) {
    const count =
      actionId === "send-payment"
        ? 1
        : (helpers.getState().custom.retryCount as number) ?? 5;

    if (state.activeFailure === "LoseNetwork" && !state.patternEnabled) {
      helpers.emit({ type: "failure", message: "Network lost — client retrying blindly…", severity: "error" });
    }

    return processRequest(count, helpers);
  },

  injectFailure: (failure) => ({ activeFailure: failure }),

  enablePattern: () => ({
    patternEnabled: true,
    custom: { processedKeys: new Set<string>(), responses: new Map() },
  }),

  applyFailureDuringRun: (failure, state, helpers) => {
    if (failure === "HighLatency") {
      helpers.emit({ type: "latency", message: "High latency detected — client timeout imminent", severity: "warning" });
      return true;
    }
    if (failure === "DuplicateMessages") {
      helpers.emit({ type: "failure", message: "Broker duplicated messages — more retries incoming", severity: "warning" });
      return true;
    }
    return false;
  },
};

async function processRequest(count: number, helpers: SimulationHelpers) {
  const state = helpers.getState();
  const speed = state.speed;
  const key = state.custom.idempotencyKey as string;
  const processedKeys = (state.custom.processedKeys as Set<string>) ?? new Set<string>();
  const responses = (state.custom.responses as Map<string, unknown>) ?? new Map();

  let paymentCount = (state.custom.paymentCount as number) ?? 0;
  let requestCount = ((state.custom.requestCount as number) ?? 0) + count;

  if (state.activeFailure === "DuplicateMessages") {
    count += 2;
    requestCount += 2;
    helpers.emit({ type: "failure", message: "DuplicateMessages: +2 extra requests injected", severity: "warning" });
  }

  const latencyMultiplier = state.activeFailure === "HighLatency" ? 2 : 1;

  helpers.updateNode("client", { status: "active", pulse: true });
  await delay((400 / speed) * latencyMultiplier);

  for (let i = 0; i < count; i++) {
    helpers.emitPacket({ sourceNode: "client", targetNode: "api", edgeId: "c-api", label: "POST" });
    helpers.emit({
      type: "request",
      message: `Request #${i + 1} sent (key: ${key})`,
      sourceNode: "client",
      targetNode: "api",
      severity: "info",
    });

    helpers.updateNode("api", { status: "processing", badge: `req-${generateId().slice(0, 6)}` });
    await delay((300 / speed) * latencyMultiplier);

    if (state.patternEnabled && processedKeys.has(key)) {
      helpers.emit({
        type: "duplicate",
        message: `Duplicate detected — returning cached response for key ${key}`,
        sourceNode: "api",
        severity: "warning",
      });
      helpers.emitPacket({ sourceNode: "api", targetNode: "client", edgeId: "c-api", label: "cached", severity: "warning", reverse: true });
      helpers.updateNode("api", { status: "success", badge: "cached" });
    } else {
      if (state.activeFailure === "LoseNetwork" && i === 0 && !state.patternEnabled) {
        helpers.emit({ type: "timeout", message: "Network timeout — client will retry", severity: "error" });
      }

      helpers.emit({
        type: "process",
        message: `Processing payment $49.99`,
        sourceNode: "api",
        targetNode: "db",
        severity: "info",
      });
      helpers.emitPacket({ sourceNode: "api", targetNode: "db", edgeId: "api-db", label: "INSERT" });

      helpers.updateNode("db", { status: "processing" });
      await delay((400 / speed) * latencyMultiplier);

      paymentCount++;
      if (state.patternEnabled) {
        processedKeys.add(key);
        responses.set(key, { paymentId: `pay-${paymentCount}`, amount: 49.99 });
      }

      const isError = paymentCount > 1 && !state.patternEnabled;
      helpers.emit({
        type: "payment",
        message: `Payment #${paymentCount} recorded in database`,
        sourceNode: "db",
        severity: isError ? "error" : "success",
      });

      helpers.updateNode("db", {
        status: isError ? "error" : "success",
        label: `${paymentCount} payment${paymentCount !== 1 ? "s" : ""}`,
      });
      helpers.updateNode("api", { status: "success" });
      helpers.emitPacket({ sourceNode: "db", targetNode: "api", edgeId: "api-db", label: "OK", severity: "success", reverse: true });
    }

    await delay(200 / speed);
  }

  helpers.updateNode("client", { status: "idle", pulse: false });
  helpers.setCustom("paymentCount", paymentCount);
  helpers.setCustom("requestCount", requestCount);
  helpers.setCustom("processedKeys", processedKeys);
  helpers.setCustom("responses", responses);

  return {
    metrics: {
      payments: Array.from({ length: paymentCount }, (_, i) => ({ time: i + 1, value: 49.99, label: `Payment ${i + 1}` })),
      duplicates: [{ time: requestCount, value: Math.max(0, requestCount - paymentCount), label: "Blocked" }],
    },
    custom: { paymentCount, requestCount, processedKeys, responses, idempotencyKey: key },
    timeline: [
      { id: "1", label: `${requestCount} requests sent`, timestamp: new Date(), status: "completed" as const },
      {
        id: "2",
        label: `${paymentCount} payments processed`,
        timestamp: new Date(),
        status: paymentCount > 1 && !state.patternEnabled ? "failed" as const : "completed" as const,
      },
    ],
  };
}
