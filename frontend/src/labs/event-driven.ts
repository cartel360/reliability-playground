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

const blogUrl = getBlogUrl("event-driven");

export const eventDrivenLab: LabPlugin = {
  id: "event-driven",
  slug: "event-driven",
  title: "Event-Driven Architecture",
  category: "DistributedSystems",
  description: "Decouple services through asynchronous event propagation.",
  problemStatement: "Services call each other directly, creating tight coupling and cascading failures.",
  patternName: "Event Broker",
  patternDescription: "Publish domain events to a broker. Services subscribe and react independently.",
  availableFailures: ["DropEvents", "OutOfOrderDelivery", "DuplicateMessages"],
  availablePatterns: ["Event Broker", "Pub/Sub"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "create-order",

  getNodes: (): Node[] => [
    { id: "orders", type: "service", position: { x: 80, y: 200 }, data: { label: "Orders", icon: "api" } },
    { id: "broker", type: "broker", position: { x: 350, y: 200 }, data: { label: "Event Broker", icon: "kafka" } },
    { id: "inventory", type: "service", position: { x: 600, y: 100 }, data: { label: "Inventory", icon: "api" } },
    { id: "notifications", type: "service", position: { x: 600, y: 200 }, data: { label: "Notifications", icon: "api" } },
    { id: "analytics", type: "service", position: { x: 600, y: 300 }, data: { label: "Analytics", icon: "api" } },
  ],

  getEdges: (): Edge[] => [
    { id: "o-i", source: "orders", target: "inventory", label: "direct", style: { strokeDasharray: "5,5" } },
    { id: "o-n", source: "orders", target: "notifications", label: "direct", style: { strokeDasharray: "5,5" } },
    { id: "o-a", source: "orders", target: "analytics", label: "direct", style: { strokeDasharray: "5,5" } },
    { id: "o-b", source: "orders", target: "broker", animated: true, hidden: true },
    { id: "b-i", source: "broker", target: "inventory", animated: true, hidden: true },
    { id: "b-n", source: "broker", target: "notifications", animated: true, hidden: true },
    { id: "b-a", source: "broker", target: "analytics", animated: true, hidden: true },
  ],

  getInitialState: () =>
    createBaseState(
      {
        orders: { status: "idle" },
        broker: { status: "idle" },
        inventory: { status: "idle" },
        notifications: { status: "idle" },
        analytics: { status: "idle" },
      },
      { servicesNotified: 0, cascadeFailure: false, subscriberCount: 3 },
      { coupling: [{ time: 0, value: 3, label: "Direct deps" }] }
    ),

  getParameters: () => [
    {
      id: "subscriber-count",
      label: "Downstream subscribers",
      type: "range",
      min: 1,
      max: 3,
      step: 1,
      defaultValue: 3,
      customKey: "subscriberCount",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand coupling",
      instruction: "Direct HTTP calls between services create tight coupling and cascading failures.",
      action: "read",
    },
    {
      id: "inventory-down",
      title: "Break inventory",
      instruction: "Click Inventory Down to simulate a downstream service failure.",
      action: "custom",
      isComplete: (s) => (s.custom.cascadeFailure as boolean),
    },
    {
      id: "run-broken",
      title: "Create order (direct calls)",
      instruction: "Create an order without the event broker. Inventory failure cascades to Orders.",
      action: "run",
      isComplete: (s) => (s.custom.cascadeFailure as boolean) && !s.patternEnabled && (s.custom.servicesNotified as number) === 0,
    },
    {
      id: "quiz",
      title: "Why did Orders fail?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "eda-why",
      isComplete: (s) => (s.custom.cascadeFailure as boolean),
    },
    {
      id: "enable",
      title: "Enable event broker",
      instruction: "Turn on the Event Broker pattern to decouple services via pub/sub.",
      action: "enable-pattern",
      isComplete: (s) => s.patternEnabled,
    },
    {
      id: "reset",
      title: "Reset state",
      instruction: "Clear the simulation. You can leave Inventory down — events still flow.",
      action: "reset",
    },
    {
      id: "run-fixed",
      title: "Create order (via broker)",
      instruction: "Create an order again. Orders succeeds even if a subscriber is slow.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.servicesNotified as number) > 0,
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
      id: "eda-why",
      question: "Why did the Orders service fail?",
      options: [
        "The database ran out of space",
        "Synchronous calls propagate failures — Inventory timeout blocked Orders",
        "Kafka was not installed",
        "The order was invalid",
      ],
      correctIndex: 1,
      explanation: "With direct coupling, a downstream timeout or failure bubbles up to the caller. Event-driven architectures isolate failures.",
    },
  ],

  getActions: () => [
    { id: "create-order", label: "Create Order", description: "Trigger downstream processing" },
    { id: "inventory-down", label: "Inventory Down", variant: "destructive", description: "Simulate service failure" },
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const notified = (state.custom.servicesNotified as number) ?? 0;
    const coupling = state.patternEnabled ? 1 : 3;
    return [
      { label: "Services notified", before: notified, after: notified, success: notified > 0 },
      { label: "Coupling score", before: coupling, after: coupling, success: coupling === 1 },
      { label: "Cascade failure", before: (state.custom.cascadeFailure as boolean) && !state.patternEnabled ? "Yes" : "No", after: (state.custom.cascadeFailure as boolean) && !state.patternEnabled ? "Yes" : "No" },
    ];
  },

  getLearningContent: (state): LabLearningContent => ({
    whatHappened: state.patternEnabled
      ? "Order event published to broker. All subscribers processed independently."
      : state.custom.cascadeFailure
        ? "Inventory failure caused Orders to fail — cascading failure across services."
        : "Orders directly called all downstream services synchronously.",
    whyItHappened: "Direct coupling means failures propagate. Each new consumer requires changing the producer.",
    howToFix: "Publish domain events to a broker. Services subscribe independently. Failures are isolated.",
    productionExamples: ["Order lifecycle events", "User activity tracking", "Microservice communication"],
    productionScenarios: [
      {
        title: "OrderCreated event",
        company: "E-commerce",
        description: "Orders publishes OrderCreated to Kafka — Inventory, Notifications, and Analytics consume independently.",
      },
      {
        title: "Cascading outage",
        company: "Microservices",
        description: "A slow Inventory service causes Orders API timeouts when using synchronous HTTP instead of async events.",
      },
    ],
    commonMistakes: ["Using events for queries", "No schema evolution strategy"],
    furtherReading: [{ title: "Building Scalable Backend Systems", url: blogUrl }],
  }),

  async executeAction(actionId, state, helpers) {
    const { emit, updateNode, setCustom, emitPacket } = helpers;
    const speed = state.speed;
    const subscriberCount = Math.min(3, Math.max(1, (state.custom.subscriberCount as number) ?? 3));
    const services = ["inventory", "notifications", "analytics"].slice(0, subscriberCount);
    const brokerEdges: Record<string, string> = {
      inventory: "b-i",
      notifications: "b-n",
      analytics: "b-a",
    };
    const directEdges: Record<string, string> = {
      inventory: "o-i",
      notifications: "o-n",
      analytics: "o-a",
    };

    if (actionId === "inventory-down") {
      updateNode("inventory", { status: "error", badge: "DOWN" });
      setCustom("cascadeFailure", true);
      emit({ type: "failure", message: "Inventory service crashed", sourceNode: "inventory", severity: "error" });
      return { custom: { ...state.custom, cascadeFailure: true } };
    }

    updateNode("orders", { status: "active" });
    emit({ type: "order", message: "Order #999 created", sourceNode: "orders", severity: "info" });
    await delay(300 / speed);

    if (state.patternEnabled) {
      updateNode("broker", { status: "processing" });
      emitPacket({ sourceNode: "orders", targetNode: "broker", edgeId: "o-b", label: "OrderCreated" });
      emit({ type: "publish", message: "OrderCreated event published", sourceNode: "orders", targetNode: "broker", severity: "info" });
      await delay(300 / speed);

      for (const svc of services) {
        emitPacket({ sourceNode: "broker", targetNode: svc, edgeId: brokerEdges[svc], label: "event" });
        emit({ type: "consume", message: `${svc}: Processing OrderCreated`, sourceNode: "broker", targetNode: svc, severity: "success" });
        updateNode(svc, { status: "success" });
        await delay(200 / speed);
      }
      updateNode("broker", { status: "success" });
      setCustom("servicesNotified", services.length);
    } else {
      for (const svc of services) {
        emitPacket({ sourceNode: "orders", targetNode: svc, edgeId: directEdges[svc], label: "HTTP" });
        emit({ type: "call", message: `Direct HTTP call to ${svc}`, sourceNode: "orders", targetNode: svc, severity: "info" });
        if (svc === "inventory" && state.custom.cascadeFailure) {
          emit({ type: "cascade", message: "Inventory timeout — Orders request fails!", severity: "error" });
          updateNode("orders", { status: "error", badge: "CASCADED" });
          setCustom("servicesNotified", 0);
          return { custom: { servicesNotified: 0, cascadeFailure: true, subscriberCount } };
        }
        updateNode(svc, { status: "success" });
        await delay(250 / speed);
      }
      setCustom("servicesNotified", services.length);
    }

    updateNode("orders", { status: "success" });
    return {
      custom: { servicesNotified: services.length, subscriberCount },
      metrics: { coupling: [{ time: 0, value: state.patternEnabled ? 1 : 3, label: "Coupling score" }] },
    };
  },

  enablePattern: () => ({ patternEnabled: true }),
};
