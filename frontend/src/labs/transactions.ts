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

const blogUrl = getBlogUrl("transactions");

export const transactionsLab: LabPlugin = {
  id: "transactions",
  slug: "transactions",
  title: "Database Transactions",
  category: "Foundations",
  description: "Understand ACID transactions and what happens when a multi-step operation fails midway.",
  problemStatement: "A money transfer debits one account then credits another. If the process crashes after debit, money disappears.",
  patternName: "Database Transaction",
  patternDescription: "Wrap related operations in a transaction. On failure, all changes roll back atomically.",
  availableFailures: ["CrashApplication", "KillDatabase", "Deadlock"],
  availablePatterns: ["Database Transaction"],
  blogUrl,
  isAvailable: true,
  primaryActionId: "transfer-crash",

  getNodes: (): Node[] => [
    { id: "app", type: "service", position: { x: 100, y: 200 }, data: { label: "Transfer Service", icon: "api" } },
    { id: "db", type: "database", position: { x: 450, y: 200 }, data: { label: "Accounts DB", icon: "database" } },
  ],

  getEdges: (): Edge[] => [
    { id: "app-db", source: "app", target: "db", animated: true, label: "BEGIN → COMMIT" },
  ],

  getInitialState: () =>
    createBaseState(
      {
        app: { status: "idle" },
        db: { status: "idle", label: "A: $1000 | B: $500" },
      },
      { accountA: 1000, accountB: 500, crashed: false, transferAmount: 200 }
    ),

  getParameters: () => [
    {
      id: "transfer-amount",
      label: "Transfer amount ($)",
      type: "range",
      min: 50,
      max: 500,
      step: 50,
      defaultValue: 200,
      customKey: "transferAmount",
    },
  ],

  getGuidedSteps: () => [
    {
      id: "intro",
      title: "Understand the problem",
      instruction: "A transfer debits one account then credits another. A crash between steps loses money.",
      action: "read",
    },
    {
      id: "run-broken",
      title: "Transfer + crash",
      instruction: "Run Transfer + Crash without a transaction boundary. Watch the debit persist after the crash.",
      action: "run",
      isComplete: (s) => (s.custom.crashed as boolean) && !s.patternEnabled,
    },
    {
      id: "quiz",
      title: "What went wrong?",
      instruction: "Answer the quiz before continuing.",
      action: "quiz",
      quizId: "tx-why",
      isComplete: (s) => (s.custom.crashed as boolean),
    },
    {
      id: "enable",
      title: "Enable transactions",
      instruction: "Turn on Database Transaction so partial updates roll back on failure.",
      action: "enable-pattern",
      isComplete: (s) => s.patternEnabled,
    },
    {
      id: "reset",
      title: "Reset state",
      instruction: "Restore account balances before running again.",
      action: "reset",
    },
    {
      id: "run-fixed",
      title: "Transfer + crash (protected)",
      instruction: "Run Transfer + Crash again. Balances should remain unchanged after rollback.",
      action: "run",
      isComplete: (s) => s.patternEnabled && (s.custom.crashed as boolean) && (s.custom.accountA as number) === 1000,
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
      id: "tx-why",
      question: "Why was $200 lost after the crash?",
      options: [
        "The database rejected the debit",
        "The debit committed but the credit never ran — no atomic boundary",
        "Account B was frozen",
        "The transfer amount was invalid",
      ],
      correctIndex: 1,
      explanation: "Without a transaction, the debit persists even when the application crashes before crediting the other account.",
    },
  ],

  getActions: () => [
    { id: "transfer", label: "Transfer $200", description: "Transfer from Account A to B" },
    { id: "transfer-crash", label: "Transfer + Crash", description: "Crash after debit", variant: "destructive" },
  ],

  getComparisonMetrics: (state): ComparisonMetric[] => {
    const accountA = (state.custom.accountA as number) ?? 1000;
    const accountB = (state.custom.accountB as number) ?? 500;
    const total = accountA + accountB;
    return [
      { label: "Account A balance", before: accountA, after: accountA },
      { label: "Account B balance", before: accountB, after: accountB },
      { label: "Total funds", before: total, after: total, success: total === 1500 },
    ];
  },

  getLearningContent: (state): LabLearningContent => {
    const crashed = state.custom.crashed as boolean;
    const accountA = state.custom.accountA as number;
    const accountB = state.custom.accountB as number;
    return {
      whatHappened: crashed
        ? state.patternEnabled
          ? "Crash occurred after debit but transaction rolled back. Balances unchanged."
          : `Crash after debit. Account A: $${accountA}, Account B: $${accountB}. $200 lost.`
        : `Transfer completed. A: $${accountA}, B: $${accountB}.`,
      whyItHappened: "Without a transaction boundary, partial updates persist even when subsequent steps fail.",
      howToFix: "Use BEGIN/COMMIT/ROLLBACK to make the transfer atomic. Either both accounts update or neither does.",
      productionExamples: ["Bank transfers", "Double-entry bookkeeping", "Inventory + payment updates"],
      productionScenarios: [
        {
          title: "Partial bank transfer",
          company: "Banking",
          description: "App crashes after debiting the sender — without a transaction, money vanishes until manual reconciliation.",
        },
        {
          title: "Order + inventory update",
          company: "E-commerce",
          description: "Payment succeeds but inventory decrement fails — transactional boundaries keep both in sync.",
        },
      ],
      commonMistakes: ["Assuming ORM SaveChanges is always transactional across services", "Long-running transactions"],
      furtherReading: [{ title: "Database Transactions Explained", url: blogUrl }],
    };
  },

  async executeAction(actionId, state, helpers) {
    const { emit, updateNode, setCustom, emitPacket } = helpers;
    const speed = state.speed;
    let accountA = state.custom.accountA as number;
    let accountB = state.custom.accountB as number;
    const crash = actionId === "transfer-crash";
    const amount = (state.custom.transferAmount as number) ?? 200;

    updateNode("app", { status: "active", pulse: true });

    if (state.patternEnabled) {
      emitPacket({ sourceNode: "app", targetNode: "db", edgeId: "app-db", label: "BEGIN" });
      emit({ type: "transaction", message: "BEGIN TRANSACTION", sourceNode: "app", targetNode: "db", severity: "info" });
      updateNode("db", { status: "processing", badge: "TX OPEN" });
    }

    await delay(400 / speed);
    emitPacket({ sourceNode: "app", targetNode: "db", edgeId: "app-db", label: "DEBIT" });
    emit({ type: "debit", message: `Debit Account A: -$${amount}`, sourceNode: "app", targetNode: "db", severity: "info" });
    accountA -= amount;
    updateNode("db", { status: "processing", label: `A: $${accountA} | B: $${accountB}` });
    await delay(400 / speed);

    if (crash) {
      emit({ type: "crash", message: "💥 Application crashed after debit!", sourceNode: "app", severity: "error" });
      updateNode("app", { status: "error", badge: "CRASHED" });

      if (state.patternEnabled) {
        await delay(300 / speed);
        emitPacket({ sourceNode: "app", targetNode: "db", edgeId: "app-db", label: "ROLLBACK", severity: "warning" });
        emit({ type: "rollback", message: "ROLLBACK — all changes reverted", sourceNode: "db", severity: "success" });
        accountA += amount;
        updateNode("db", { status: "success", label: `A: $${accountA} | B: $${accountB}`, badge: "ROLLED BACK" });
      } else {
        updateNode("db", { status: "error", label: `A: $${accountA} | B: $${accountB}`, badge: "INCONSISTENT" });
      }

      setCustom("crashed", true);
      setCustom("accountA", accountA);
      setCustom("accountB", accountB);

      return {
        custom: { accountA, accountB, crashed: true, transferAmount: amount },
        timeline: [
          { id: "1", label: "Debit completed", timestamp: new Date(), status: "completed" },
          { id: "2", label: state.patternEnabled ? "Rollback" : "Money lost", timestamp: new Date(), status: state.patternEnabled ? "completed" : "failed" },
        ],
      };
    }

    emitPacket({ sourceNode: "app", targetNode: "db", edgeId: "app-db", label: "CREDIT" });
    emit({ type: "credit", message: `Credit Account B: +$${amount}`, sourceNode: "app", targetNode: "db", severity: "info" });
    accountB += amount;
    await delay(400 / speed);

    if (state.patternEnabled) {
      emitPacket({ sourceNode: "app", targetNode: "db", edgeId: "app-db", label: "COMMIT", severity: "success" });
      emit({ type: "commit", message: "COMMIT — transfer complete", sourceNode: "db", severity: "success" });
    }

    updateNode("app", { status: "success" });
    updateNode("db", { status: "success", label: `A: $${accountA} | B: $${accountB}` });
    setCustom("accountA", accountA);
    setCustom("accountB", accountB);
    setCustom("crashed", false);

    return {
      custom: { accountA, accountB, crashed: false, transferAmount: amount },
      timeline: [{ id: "1", label: "Transfer complete", timestamp: new Date(), status: "completed" }],
    };
  },

  enablePattern: () => ({ patternEnabled: true }),
};
