export interface ExplorerScenario {
  id: string;
  templateId: string;
  title: string;
  steps: string[];
  /** Node labels to mark failed when starting scenario */
  failLabels?: string[];
  /** Patterns to enable when starting scenario */
  enablePatterns?: import("@/lib/explorer-simulator").ExplorerPattern[];
}

export const explorerScenarios: ExplorerScenario[] = [
  {
    id: "outbox-kafka-down",
    templateId: "order-outbox",
    title: "Kafka outage without Outbox",
    steps: [
      "Load the Order + Outbox + Kafka template",
      "Double-click Kafka to kill the broker",
      "Run simulation — watch the publish fail",
      "Enable Transactional Outbox and run again",
    ],
    failLabels: ["kafka"],
  },
  {
    id: "outbox-kafka-down-fixed",
    templateId: "order-outbox",
    title: "Kafka outage with Outbox",
    steps: [
      "Kill Kafka, enable Outbox, then Run",
      "Order saves atomically; publisher retries later",
    ],
    failLabels: ["kafka"],
    enablePatterns: ["outbox"],
  },
  {
    id: "cascade-api-down",
    templateId: "basic-api",
    title: "Database failure cascade",
    steps: [
      "Kill the Database node",
      "Run without Circuit Breaker — calls keep failing",
      "Enable Circuit Breaker and run again — fail fast",
    ],
    failLabels: ["database"],
  },
  {
    id: "saga-shipping-fail",
    templateId: "microservices-saga",
    title: "Saga: shipping fails mid-flow",
    steps: [
      "Kill Shipping after loading the Saga template",
      "Run — Order, Inventory, Payment succeed but Shipping fails",
      "Observe partial state; Saga should compensate",
    ],
    failLabels: ["shipping"],
  },
  {
    id: "cache-stampede",
    templateId: "api-cache-db",
    title: "Cache miss under load",
    steps: [
      "Run with Redis healthy — cache hit on repeat",
      "Kill Redis and run again — every request hits DB",
    ],
    failLabels: ["redis"],
  },
];
