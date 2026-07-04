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

const blogUrl = getBlogUrl("outbox-pattern");

export const outboxPatternLab: LabPlugin = {
  id: "outbox-pattern",
  slug: "outbox-pattern",
  title: "Outbox Pattern",
  category: "DistributedSystems",
  description: "Reliably publish events even when the message broker is temporarily unavailable.",
  problemStatement: "An order is saved but the Kafka publish fails. The event is lost and downstream services never know.",
  patternName: "Transactional Outbox",
  patternDescription: "Write events to an outbox table in the same DB transaction. A background publisher delivers them reliably.",
  availableFailures: ["KafkaFailure", "CrashApplication", "DropEvents"],
  availablePatterns: ["Transactional Outbox"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "place-order",

  getNodes: (): Node[] => [
    { id: "api", type: "service", position: { x: 80, y: 200 }, data: { label: "Order API", icon: "api" } },
    { id: "db", type: "database", position: { x: 320, y: 200 }, data: { label: "Database + Outbox", icon: "database" } },
    { id: "publisher", type: "worker", position: { x: 560, y: 120 }, data: { label: "Outbox Publisher", icon: "worker" } },
    { id: "kafka", type: "broker", position: { x: 560, y: 280 }, data: { label: "Kafka", icon: "kafka" } },
    { id: "inventory", type: "service", position: { x: 800, y: 200 }, data: { label: "Inventory Service", icon: "api" } },
  ],

  getEdges: (): Edge[] => [
    { id: "api-db", source: "api", target: "db", animated: true },
    { id: "db-pub", source: "db", target: "publisher" },
    { id: "pub-kafka", source: "publisher", target: "kafka", animated: true },
    { id: "kafka-inv", source: "kafka", target: "inventory", animated: true },
  ],

  getInitialState: () =>
    createBaseState(
      {
        api: { status: "idle" }, db: { status: "idle" }, publisher: { status: "idle" },
        kafka: { status: "idle" }, inventory: { status: "idle", label: "Unaware" },
      },
      { orderSaved: false, eventDelivered: false, kafkaDown: false, publisherRetries: 2 }
    ),

  getParameters: () => [
    {
      id: "publisher-retries",
      label: "Publisher retry attempts",
      type: "range",
      min: 1,
      max: 5,
      step: 1,
      defaultValue: 2,
      customKey: "publisherRetries",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand dual writes",
      instruction: "Saving an order and publishing an event are two separate operations. One can fail without the other.",
      action: "read",
    },
    {
      id: "kafka-down",
      title: "Simulate Kafka failure",
      instruction: "Click Kafka Unavailable to take the broker down.",
      action: "custom",
      isComplete: (s) => (s.custom.kafkaDown as boolean),
    },
    {
      id: "run-broken",
      title: "Place order (no outbox)",
      instruction: "Place an order without the outbox pattern. The event will be lost.",
      action: "run",
      isComplete: (s) => (s.custom.orderSaved as boolean) && !(s.custom.eventDelivered as boolean) && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "Why was the event lost?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "outbox-why",
      isComplete: (s) => (s.custom.orderSaved as boolean),
    },
    {
      id: "enable",
      title: "Enable outbox",
      instruction: "Turn on Transactional Outbox so events are saved atomically with the order.",
      action: "enable-pattern",
      isComplete: (s) => s.patternEnabled,
    },
    {
      id: "reset",
      title: "Reset and retry",
      instruction: "Reset, set Kafka unavailable again, then place the order with outbox enabled.",
      action: "reset",
    },
    {
      id: "run-fixed",
      title: "Place order (with outbox)",
      instruction: "Place the order again. The publisher should retry and deliver the event.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.eventDelivered as boolean),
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
      id: "outbox-why",
      question: "Why was the Inventory Service never notified?",
      options: [
        "The order was not saved",
        "Database and Kafka writes are not atomic — publish failed after save",
        "Inventory Service was offline",
        "The API used GET instead of POST",
      ],
      correctIndex: 1,
      explanation: "Dual writes to database and message broker are not atomic. The order commits but the Kafka publish can fail independently.",
    },
  ],

  getActions: () => [
    { id: "place-order", label: "Place Order", description: "Create order and publish event" },
    { id: "kafka-failure", label: "Kafka Unavailable", variant: "destructive", description: "Simulate broker failure" },
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const orderSaved = (state.custom.orderSaved as boolean) ?? false;
    const eventDelivered = (state.custom.eventDelivered as boolean) ?? false;
    return [
      { label: "Order saved", before: orderSaved ? "Yes" : "No", after: orderSaved ? "Yes" : "No" },
      { label: "Event delivered", before: eventDelivered ? "Yes" : "No", after: eventDelivered ? "Yes" : "No", success: eventDelivered },
      { label: "Downstream synced", before: eventDelivered ? "Yes" : "No", after: eventDelivered ? "Yes" : "No", success: eventDelivered },
    ];
  },

  getLearningContent: (state): LabLearningContent => ({
    whatHappened: state.custom.orderSaved
      ? state.custom.eventDelivered
        ? "Order saved and event delivered to Inventory Service."
        : "Order saved but Inventory Service never received the event."
      : "No order placed yet.",
    whyItHappened: "Dual writes to database and message broker are not atomic. One can succeed while the other fails.",
    howToFix: "Write the event to an outbox table in the same transaction as the order. A background worker publishes from the outbox.",
    productionExamples: ["E-commerce order events", "User registration notifications", "Payment confirmations"],
    productionScenarios: [
      {
        title: "Lost order event",
        company: "E-commerce",
        description: "Order saved to Postgres but Kafka publish fails — inventory never reserves stock and the order ships without items.",
      },
      {
        title: "Debezium outbox",
        company: "Change Data Capture",
        description: "CDC tools read the outbox table and stream events to Kafka, decoupling publish from the request path.",
      },
    ],
    commonMistakes: ["Deleting outbox entries before confirming delivery", "No retry on publisher failure"],
    furtherReading: [{ title: "Building Scalable Backend Systems", url: blogUrl }],
  }),

  async executeAction(actionId, state, helpers) {
    const { emit, updateNode, setCustom, emitPacket } = helpers;
    const speed = state.speed;

    if (actionId === "kafka-failure") {
      setCustom("kafkaDown", true);
      updateNode("kafka", { status: "error", badge: "DOWN" });
      emit({ type: "failure", message: "Kafka broker unavailable", sourceNode: "kafka", severity: "error" });
      return { custom: { ...state.custom, kafkaDown: true } };
    }

    updateNode("api", { status: "active" });
    emit({ type: "order", message: "Creating order #1234...", sourceNode: "api", severity: "info" });
    await delay(400 / speed);

    let eventDelivered = false;

    if (state.patternEnabled) {
      emitPacket({ sourceNode: "api", targetNode: "db", edgeId: "api-db", label: "TX" });
      emit({ type: "transaction", message: "BEGIN — save order + outbox event atomically", sourceNode: "api", targetNode: "db", severity: "info" });
      updateNode("db", { status: "success", label: "Order + Outbox saved" });
      await delay(400 / speed);

      if (state.custom.kafkaDown) {
        const retries = (state.custom.publisherRetries as number) ?? 2;
        emit({ type: "retry", message: `Publisher: Kafka down, will retry (${retries} attempts)...`, sourceNode: "publisher", severity: "warning" });
        updateNode("publisher", { status: "processing", badge: "RETRYING" });
        await delay(600 / speed);
        setCustom("kafkaDown", false);
        updateNode("kafka", { status: "idle", badge: undefined });
        emit({ type: "recovery", message: "Kafka recovered", sourceNode: "kafka", severity: "success" });
      }

      emitPacket({ sourceNode: "publisher", targetNode: "kafka", edgeId: "pub-kafka", label: "OrderCreated" });
      emit({ type: "publish", message: "Publisher delivers OrderCreated event", sourceNode: "publisher", targetNode: "kafka", severity: "success" });
      emitPacket({ sourceNode: "kafka", targetNode: "inventory", edgeId: "kafka-inv", label: "consume" });
      emit({ type: "consume", message: "Inventory reserves stock for order #1234", sourceNode: "kafka", targetNode: "inventory", severity: "success" });
      updateNode("inventory", { status: "success", label: "Stock reserved" });
      eventDelivered = true;
      setCustom("orderSaved", true);
      setCustom("eventDelivered", true);
    } else {
      emitPacket({ sourceNode: "api", targetNode: "db", edgeId: "api-db", label: "INSERT" });
      updateNode("db", { status: "success", label: "Order saved" });
      emit({ type: "saved", message: "Order #1234 saved to database", sourceNode: "db", severity: "success" });
      await delay(300 / speed);

      if (state.custom.kafkaDown) {
        emitPacket({ sourceNode: "api", targetNode: "kafka", edgeId: "pub-kafka", label: "FAIL", severity: "error" });
        emit({ type: "failed", message: "Kafka publish FAILED — event lost!", sourceNode: "api", targetNode: "kafka", severity: "error" });
        updateNode("kafka", { status: "error" });
        updateNode("inventory", { status: "error", label: "Never notified" });
        setCustom("orderSaved", true);
        setCustom("eventDelivered", false);
        eventDelivered = false;
      } else {
        emitPacket({ sourceNode: "publisher", targetNode: "kafka", edgeId: "pub-kafka", label: "OrderCreated" });
        emit({ type: "publish", message: "Event published to Kafka", severity: "success" });
        updateNode("inventory", { status: "success", label: "Stock reserved" });
        setCustom("orderSaved", true);
        setCustom("eventDelivered", true);
        eventDelivered = true;
      }
    }

    updateNode("api", { status: "idle" });
    return {
      custom: { orderSaved: true, eventDelivered, kafkaDown: state.custom.kafkaDown },
      timeline: [{ id: "1", label: eventDelivered ? "Event delivered" : "Event lost", timestamp: new Date(), status: eventDelivered ? "completed" : "failed" }],
    };
  },

  enablePattern: () => ({ patternEnabled: true }),
};
