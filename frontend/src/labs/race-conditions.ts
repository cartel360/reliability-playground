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

const blogUrl = getBlogUrl("race-conditions");

export const raceConditionsLab: LabPlugin = {
  id: "race-conditions",
  slug: "race-conditions",
  title: "Race Conditions",
  category: "Foundations",
  description: "See what happens when two concurrent requests modify shared state without coordination.",
  problemStatement: "Two users attempt to purchase the last item in inventory simultaneously. Without synchronization, inventory can go negative.",
  patternName: "Database Lock",
  patternDescription: "Use pessimistic locks or version-based optimistic concurrency to ensure only one transaction wins.",
  availableFailures: ["HighLatency", "Deadlock"],
  availablePatterns: ["Database Lock", "Optimistic Concurrency"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "buy-last-item",

  getNodes: (): Node[] => [
    { id: "user-a", type: "service", position: { x: 50, y: 100 }, data: { label: "User A", icon: "client" } },
    { id: "user-b", type: "service", position: { x: 50, y: 300 }, data: { label: "User B", icon: "client" } },
    { id: "api", type: "service", position: { x: 350, y: 200 }, data: { label: "Order API", icon: "api" } },
    { id: "db", type: "database", position: { x: 650, y: 200 }, data: { label: "Inventory DB", icon: "database" } },
  ],

  getEdges: (): Edge[] => [
    { id: "a-api", source: "user-a", target: "api", animated: true },
    { id: "b-api", source: "user-b", target: "api", animated: true },
    { id: "api-db", source: "api", target: "db", animated: true },
  ],

  getInitialState: () =>
    createBaseState(
      {
        "user-a": { status: "idle" },
        "user-b": { status: "idle" },
        api: { status: "idle" },
        db: { status: "idle", label: "Stock: 1" },
      },
      { inventory: 1, orders: 0, initialInventory: 1 },
      { inventory: [{ time: 0, value: 1, label: "Initial" }] }
    ),

  getParameters: () => [
    {
      id: "initial-inventory",
      label: "Starting inventory",
      type: "range",
      min: 1,
      max: 5,
      step: 1,
      defaultValue: 1,
      customKey: "initialInventory",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand the problem",
      instruction: "Two users try to buy the last item at the same time. Without locking, both can succeed.",
      action: "read",
    },
    {
      id: "run-broken",
      title: "Run without protection",
      instruction: "Click Run to simulate concurrent purchases. Watch both requests hit the API.",
      action: "run",
      isComplete: (s) => (s.custom.orders as number) > 0 && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "What went wrong?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "race-why",
      isComplete: (s) => (s.custom.orders as number) > 0,
    },
    {
      id: "enable",
      title: "Enable database lock",
      instruction: "Turn on the Database Lock pattern to serialize conflicting updates.",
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
      instruction: "Run again. Only one user should succeed; the other is rejected.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.inventory as number) >= 0 && (s.custom.orders as number) === 1,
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
      id: "race-why",
      question: "Why did inventory go negative?",
      options: [
        "The database was read-only",
        "Both transactions read the same value before either wrote",
        "User B had admin privileges",
        "The API cached stale inventory",
      ],
      correctIndex: 1,
      explanation: "Without locking, both requests read inventory=1 before either decrements it. Both proceed and oversell.",
    },
  ],

  getActions: () => [
    { id: "buy-last-item", label: "Both Buy Last Item", description: "Simulate concurrent purchases" },
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const inventory = (state.custom.inventory as number) ?? 1;
    const orders = (state.custom.orders as number) ?? 0;
    return [
      { label: "Final inventory", before: inventory, after: inventory, success: inventory >= 0 },
      { label: "Orders placed", before: orders, after: orders },
      { label: "Oversold", before: inventory < 0 ? "Yes" : "No", after: inventory < 0 ? "Yes" : "No", success: inventory >= 0 },
    ];
  },

  getLearningContent: (state): LabLearningContent => {
    const inventory = state.custom.inventory as number;
    const orders = state.custom.orders as number;
    return {
      whatHappened: inventory < 0
        ? `Both users succeeded. Inventory is now ${inventory}. Overselling occurred.`
        : orders === 2 && inventory === 0
          ? "Both requests processed but only one should have succeeded."
          : `One user succeeded. Inventory: ${inventory}.`,
      whyItHappened: "Read-modify-write without locking allows both transactions to read the same inventory value before either writes.",
      howToFix: "Use SELECT FOR UPDATE (pessimistic) or a version column (optimistic) to serialize conflicting updates.",
      productionExamples: ["Ticketmaster seat selection", "Flash sale inventory", "Bank account balance updates"],
      productionScenarios: [
        {
          title: "Flash sale overselling",
          company: "E-commerce",
          description: "Thousands of buyers hit Buy on the last unit simultaneously — without row locks, inventory goes negative.",
        },
        {
          title: "Ticketmaster seat holds",
          company: "Ticketmaster",
          description: "Seat selection uses pessimistic locking so only one buyer can hold a seat during checkout.",
        },
      ],
      commonMistakes: ["Checking inventory in application code only", "Using READ UNCOMMITTED for inventory"],
      furtherReading: [{ title: "Race Conditions Explained", url: blogUrl }],
    };
  },

  async executeAction(_actionId, state, helpers) {
    const { emit, updateNode, setCustom, emitPacket } = helpers;
    const speed = state.speed;
    const startInventory = (state.custom.initialInventory as number) ?? 1;
    let inventory = startInventory;
    let orders = 0;

    updateNode("db", { status: "idle", label: `Stock: ${startInventory}` });
    updateNode("user-a", { status: "active", pulse: true });
    updateNode("user-b", { status: "active", pulse: true });

    emitPacket({ sourceNode: "user-a", targetNode: "api", edgeId: "a-api", label: "BUY" });
    emit({ type: "request", message: "User A: Buy last item", sourceNode: "user-a", targetNode: "api", severity: "info" });
    emitPacket({ sourceNode: "user-b", targetNode: "api", edgeId: "b-api", label: "BUY" });
    emit({ type: "request", message: "User B: Buy last item", sourceNode: "user-b", targetNode: "api", severity: "info" });
    await delay(300 / speed);

    updateNode("api", { status: "processing" });

    if (state.patternEnabled) {
      emitPacket({ sourceNode: "api", targetNode: "db", edgeId: "api-db", label: "LOCK" });
      emit({ type: "lock", message: "Acquiring row lock on inventory...", sourceNode: "api", targetNode: "db", severity: "info" });
      updateNode("db", { status: "locked", badge: "LOCKED" });
      await delay(400 / speed);

      emit({ type: "read", message: `User A reads inventory: ${startInventory}`, sourceNode: "db", severity: "info" });
      inventory--;
      orders++;
      emit({ type: "write", message: `User A purchase successful. Inventory: ${inventory}`, sourceNode: "db", severity: "success" });
      await delay(300 / speed);

      emit({ type: "read", message: `User B reads inventory: ${inventory}`, sourceNode: "db", severity: "info" });
      emitPacket({ sourceNode: "api", targetNode: "user-b", edgeId: "b-api", label: "REJECT", severity: "warning", reverse: true });
      emit({ type: "reject", message: "User B purchase rejected — out of stock", sourceNode: "api", targetNode: "user-b", severity: "warning" });
      updateNode("user-a", { status: "success" });
      updateNode("user-b", { status: "error", badge: "REJECTED" });
    } else {
      emitPacket({ sourceNode: "api", targetNode: "db", edgeId: "api-db", label: "READ" });
      emit({ type: "read", message: `User A reads inventory: ${startInventory} (no lock)`, sourceNode: "db", severity: "info" });
      emit({ type: "read", message: `User B reads inventory: ${startInventory} (no lock)`, sourceNode: "db", severity: "info" });
      await delay(400 / speed);

      inventory -= 2;
      orders = 2;
      emit({ type: "write", message: `Both purchases committed. Inventory: ${inventory}`, sourceNode: "db", severity: "error" });
      updateNode("user-a", { status: "success" });
      updateNode("user-b", { status: "success" });
      updateNode("db", { status: "error", label: `Stock: ${inventory}`, badge: "OVERSOLD" });
    }

    updateNode("api", { status: state.patternEnabled ? "success" : "error" });
    setCustom("inventory", inventory);
    setCustom("orders", orders);

    return {
      custom: { inventory, orders, initialInventory: startInventory },
      metrics: { inventory: [{ time: 1, value: inventory, label: "Final" }] },
      timeline: [
        { id: "1", label: "Concurrent requests", timestamp: new Date(), status: "completed" },
        { id: "2", label: `Inventory: ${inventory}`, timestamp: new Date(), status: inventory < 0 ? "failed" : "completed" },
      ],
    };
  },

  enablePattern: () => ({ patternEnabled: true }),
};
