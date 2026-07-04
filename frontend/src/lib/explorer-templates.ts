import type { ExplorerTemplate } from "@/types/lab";

export const explorerTemplates: ExplorerTemplate[] = [
  {
    id: "basic-api",
    title: "Basic API + Database",
    description: "Simple CRUD flow — the starting point for most backends.",
    tip: "Run simulation to see request flow. What happens if the DB goes down?",
    nodes: [
      { id: "client", type: "service", position: { x: 50, y: 150 }, data: { label: "Client", icon: "client" } },
      { id: "api", type: "service", position: { x: 280, y: 150 }, data: { label: "API", icon: "api" } },
      { id: "db", type: "database", position: { x: 510, y: 150 }, data: { label: "Database", icon: "database" } },
    ],
    edges: [
      { id: "c-a", source: "client", target: "api", animated: true },
      { id: "a-d", source: "api", target: "db", animated: true },
    ],
  },
  {
    id: "order-outbox",
    title: "Order + Outbox + Kafka",
    description: "Build the Outbox pattern — save order and event atomically, publish async.",
    tip: "Disconnect Kafka and observe: without Outbox, events are lost.",
    suggestedScenarioId: "outbox-kafka-down",
    nodes: [
      { id: "api", type: "service", position: { x: 40, y: 160 }, data: { label: "Order API", icon: "api" } },
      { id: "db", type: "database", position: { x: 240, y: 160 }, data: { label: "DB + Outbox", icon: "database" } },
      { id: "publisher", type: "worker", position: { x: 440, y: 80 }, data: { label: "Publisher", icon: "worker" } },
      { id: "kafka", type: "broker", position: { x: 440, y: 240 }, data: { label: "Kafka", icon: "kafka" } },
      { id: "inventory", type: "service", position: { x: 640, y: 160 }, data: { label: "Inventory", icon: "api" } },
    ],
    edges: [
      { id: "a-d", source: "api", target: "db", animated: true },
      { id: "d-p", source: "db", target: "publisher" },
      { id: "p-k", source: "publisher", target: "kafka", animated: true },
      { id: "k-i", source: "kafka", target: "inventory", animated: true },
    ],
  },
  {
    id: "microservices-saga",
    title: "Saga Microservices",
    description: "Order → Inventory → Payment → Shipping with orchestrator.",
    tip: "Simulate shipping failure — without Saga, partial state remains.",
    suggestedScenarioId: "saga-shipping-fail",
    nodes: [
      { id: "orch", type: "service", position: { x: 40, y: 180 }, data: { label: "Orchestrator", icon: "api" } },
      { id: "order", type: "service", position: { x: 260, y: 60 }, data: { label: "Order", icon: "api" } },
      { id: "inv", type: "service", position: { x: 260, y: 180 }, data: { label: "Inventory", icon: "api" } },
      { id: "pay", type: "service", position: { x: 260, y: 300 }, data: { label: "Payment", icon: "api" } },
      { id: "ship", type: "service", position: { x: 480, y: 180 }, data: { label: "Shipping", icon: "api" } },
    ],
    edges: [
      { id: "o-order", source: "orch", target: "order", animated: true },
      { id: "o-inv", source: "orch", target: "inv", animated: true },
      { id: "o-pay", source: "orch", target: "pay", animated: true },
      { id: "o-ship", source: "orch", target: "ship", animated: true },
    ],
  },
  {
    id: "api-cache-db",
    title: "API + Redis + Database",
    description: "Read-through cache — fast path vs DB fallback when cache is down.",
    tip: "Kill Redis and watch every request hit the database.",
    suggestedScenarioId: "cache-stampede",
    nodes: [
      { id: "client", type: "service", position: { x: 40, y: 150 }, data: { label: "Client", icon: "client" } },
      { id: "api", type: "service", position: { x: 240, y: 150 }, data: { label: "API", icon: "api" } },
      { id: "redis", type: "cache", position: { x: 440, y: 60 }, data: { label: "Redis", icon: "cache" } },
      { id: "db", type: "database", position: { x: 440, y: 240 }, data: { label: "Database", icon: "database" } },
    ],
    edges: [
      { id: "c-a", source: "client", target: "api", animated: true },
      { id: "a-r", source: "api", target: "redis", animated: true, label: "cache?" },
      { id: "a-d", source: "api", target: "db", animated: true, label: "fallback" },
    ],
  },
];
