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
import { delay } from "@/lib/utils";

const blogUrl = getBlogUrl("saga-pattern");

export const sagaPatternLab: LabPlugin = {
  id: "saga-pattern",
  slug: "saga-pattern",
  title: "Saga Pattern",
  category: "DistributedSystems",
  description: "Coordinate distributed transactions with compensating actions.",
  problemStatement: "Order placement spans Order, Inventory, Payment, and Shipping services. Shipping fails leaving partial state.",
  patternName: "Saga Orchestration",
  patternDescription: "Execute steps sequentially. On failure, run compensating transactions to undo completed steps.",
  availableFailures: ["CrashApplication", "LoseNetwork", "HighLatency"],
  availablePatterns: ["Choreography Saga", "Orchestration Saga"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "shipping-fail",

  getNodes: (): Node[] => [
    { id: "orchestrator", type: "service", position: { x: 80, y: 200 }, data: { label: "Saga Orchestrator", icon: "api" } },
    { id: "order", type: "service", position: { x: 300, y: 80 }, data: { label: "Order", icon: "api" } },
    { id: "inventory", type: "service", position: { x: 300, y: 200 }, data: { label: "Inventory", icon: "api" } },
    { id: "payment", type: "service", position: { x: 300, y: 320 }, data: { label: "Payment", icon: "api" } },
    { id: "shipping", type: "service", position: { x: 300, y: 440 }, data: { label: "Shipping", icon: "api" } },
  ],

  getEdges: (): Edge[] => [
    { id: "o-order", source: "orchestrator", target: "order", animated: true },
    { id: "o-inv", source: "orchestrator", target: "inventory", animated: true },
    { id: "o-pay", source: "orchestrator", target: "payment", animated: true },
    { id: "o-ship", source: "orchestrator", target: "shipping", animated: true },
  ],

  getInitialState: () =>
    createBaseState(
      {
        orchestrator: { status: "idle" },
        order: { status: "idle" }, inventory: { status: "idle" },
        payment: { status: "idle" }, shipping: { status: "idle" },
      },
      { steps: [] as string[], compensated: false, failAtStep: 4 }
    ),

  getParameters: () => [
    {
      id: "fail-at-step",
      label: "Fail at step",
      type: "range",
      min: 1,
      max: 4,
      step: 1,
      defaultValue: 4,
      customKey: "failAtStep",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand sagas",
      instruction: "A checkout spans multiple services. If shipping fails, earlier steps leave inconsistent state.",
      action: "read",
    },
    {
      id: "run-broken",
      title: "Run with shipping failure",
      instruction: "Run Place Order + Shipping Fail without saga compensation.",
      action: "run",
      isComplete: (s) => (s.custom.steps as string[]).includes("shipping-failed") && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "Why inconsistent state?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "saga-why",
      isComplete: (s) => (s.custom.steps as string[]).length > 0,
    },
    {
      id: "enable",
      title: "Enable saga orchestration",
      instruction: "Turn on Saga Orchestration to run compensating transactions on failure.",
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
      title: "Run with compensation",
      instruction: "Run shipping failure again. Payment should be refunded and inventory released.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.compensated as boolean),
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
      id: "saga-why",
      question: "Why does partial failure leave inconsistent state?",
      options: [
        "Services share one database",
        "Each microservice has its own transaction — no global rollback",
        "The orchestrator crashed",
        "Network latency was too high",
      ],
      correctIndex: 1,
      explanation: "Microservices cannot use a single ACID transaction across service boundaries. Partial commits persist unless explicitly compensated.",
    },
  ],

  getActions: () => [
    { id: "place-order", label: "Place Order", description: "Run full order flow" },
    { id: "shipping-fail", label: "Place Order + Shipping Fail", variant: "destructive" },
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const steps = (state.custom.steps as string[]) ?? [];
    const compensated = (state.custom.compensated as boolean) ?? false;
    const failed = steps.includes("shipping-failed");
    return [
      { label: "Steps completed", before: steps.filter((s) => !s.includes("failed")).length, after: steps.filter((s) => !s.includes("failed")).length },
      { label: "Failure occurred", before: failed ? "Yes" : "No", after: failed ? "Yes" : "No" },
      { label: "Compensated", before: compensated ? "Yes" : "No", after: compensated ? "Yes" : "No", success: !failed || compensated },
    ];
  },

  getLearningContent: (state): LabLearningContent => {
    const compensated = state.custom.compensated as boolean;
    const steps = state.custom.steps as string[];
    return {
      whatHappened: compensated
        ? "Shipping failed but saga compensated: payment refunded, inventory released, order cancelled."
        : steps.includes("shipping-failed")
          ? "Shipping failed. Order, inventory, and payment remain in inconsistent state."
          : "Order flow completed successfully.",
      whyItHappened: "Microservices can't use a single database transaction. Partial failures leave inconsistent distributed state.",
      howToFix: "Implement compensating transactions for each step. On failure, execute compensations in reverse order.",
      productionExamples: ["E-commerce checkout", "Travel booking (flight + hotel + car)", "Food delivery"],
      productionScenarios: [
        {
          title: "Checkout compensation",
          company: "E-commerce",
          description: "Payment captured and inventory reserved, but shipping API fails — saga refunds payment and releases stock.",
        },
        {
          title: "Travel booking",
          company: "Travel",
          description: "Flight booked, hotel fails — choreography saga emits cancel-flight events to undo prior steps.",
        },
      ],
      commonMistakes: ["Non-idempotent compensations", "Missing timeout handling in saga steps"],
      furtherReading: [{ title: "Building Scalable Backend Systems", url: blogUrl }],
    };
  },

  async executeAction(actionId, state, helpers) {
    const shippingFails = actionId === "shipping-fail";
    return runSaga(shippingFails, helpers);
  },

  enablePattern: () => ({ patternEnabled: true }),
};

async function runSaga(shippingFails: boolean, helpers: SimulationHelpers) {
  const { emit, updateNode, setCustom, emitPacket } = helpers;
  const state = helpers.getState();
  const speed = state.speed;
  const steps: string[] = [];

  updateNode("orchestrator", { status: "active", pulse: true });

  const edgeMap: Record<string, string> = {
    order: "o-order",
    inventory: "o-inv",
    payment: "o-pay",
    shipping: "o-ship",
  };

  const runStep = async (node: string, label: string, successMsg: string) => {
    steps.push(node);
    emitPacket({ sourceNode: "orchestrator", targetNode: node, edgeId: edgeMap[node], label: "step" });
    emit({ type: "step", message: label, sourceNode: "orchestrator", targetNode: node, severity: "info" });
    updateNode(node, { status: "processing" });
    await delay(400 / speed);
    updateNode(node, { status: "success" });
    emit({ type: "success", message: successMsg, sourceNode: node, severity: "success" });
  };

  await runStep("order", "Step 1: Create order", "Order #5678 created");
  await runStep("inventory", "Step 2: Reserve inventory", "Inventory reserved");
  await runStep("payment", "Step 3: Process payment", "Payment of $99.99 captured");

  emitPacket({ sourceNode: "orchestrator", targetNode: "shipping", edgeId: "o-ship", label: "step" });
  emit({ type: "step", message: "Step 4: Schedule shipping", sourceNode: "orchestrator", targetNode: "shipping", severity: "info" });
  updateNode("shipping", { status: "processing" });
  await delay(400 / speed);

  if (shippingFails) {
    steps.push("shipping-failed");
    emit({ type: "failure", message: "Shipping service unavailable!", sourceNode: "shipping", severity: "error" });
    updateNode("shipping", { status: "error", badge: "FAILED" });

    if (state.patternEnabled) {
      emit({ type: "compensate", message: "Starting compensation...", sourceNode: "orchestrator", severity: "warning" });
      await delay(300 / speed);
      emitPacket({ sourceNode: "payment", targetNode: "orchestrator", edgeId: "o-pay", label: "refund", severity: "warning", reverse: true });
      emit({ type: "compensate", message: "Compensate: Refund payment", sourceNode: "payment", severity: "info" });
      updateNode("payment", { status: "idle", badge: "REFUNDED" });
      await delay(300 / speed);
      emitPacket({ sourceNode: "inventory", targetNode: "orchestrator", edgeId: "o-inv", label: "release", severity: "warning", reverse: true });
      emit({ type: "compensate", message: "Compensate: Release inventory", sourceNode: "inventory", severity: "info" });
      updateNode("inventory", { status: "idle", badge: "RELEASED" });
      await delay(300 / speed);
      emitPacket({ sourceNode: "order", targetNode: "orchestrator", edgeId: "o-order", label: "cancel", severity: "warning", reverse: true });
      emit({ type: "compensate", message: "Compensate: Cancel order", sourceNode: "order", severity: "info" });
      updateNode("order", { status: "idle", badge: "CANCELLED" });
      setCustom("compensated", true);
    } else {
      updateNode("orchestrator", { status: "error" });
      setCustom("compensated", false);
    }
  } else {
    updateNode("shipping", { status: "success" });
    emit({ type: "success", message: "Shipping scheduled", sourceNode: "shipping", severity: "success" });
  }

  updateNode("orchestrator", { status: shippingFails && !state.patternEnabled ? "error" : "success", pulse: false });
  setCustom("steps", steps);

  return {
    custom: { steps, compensated: shippingFails && state.patternEnabled },
    timeline: steps.map((s, i) => ({ id: String(i), label: s, timestamp: new Date(), status: s.includes("failed") ? "failed" as const : "completed" as const })),
  };
}
