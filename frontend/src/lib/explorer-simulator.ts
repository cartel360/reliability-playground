import type { Node, Edge } from "@xyflow/react";
import type { NodeVisualState } from "@/types/lab";
import { delay } from "@/lib/utils";

export type ExplorerPattern =
  | "outbox"
  | "circuit-breaker"
  | "idempotency"
  | "distributed-lock"
  | "retry-policy";

export type LogSeverity = "info" | "success" | "warning" | "error";

export interface ExplorerLog {
  id: string;
  message: string;
  severity: LogSeverity;
  nodeId?: string;
  edgeId?: string;
  timestamp: Date;
}

export interface ExplorerInsight {
  title: string;
  body: string;
  suggestedPattern?: ExplorerPattern;
  labSlug?: string;
}

export interface SimulationCallbacks {
  onLog: (log: Omit<ExplorerLog, "id" | "timestamp">) => void;
  onNodeState: (nodeId: string, state: Partial<NodeVisualState>) => void;
  onEdgeActive: (edgeId: string, active: boolean) => void;
  speed?: number;
}

function nodeLabel(node: Node): string {
  return String((node.data as { label?: string }).label ?? node.id).toLowerCase();
}

function nodeIcon(node: Node): string {
  return String((node.data as { icon?: string }).icon ?? "");
}

function isBroker(node: Node): boolean {
  const label = nodeLabel(node);
  return nodeIcon(node) === "kafka" || nodeIcon(node) === "broker" || label.includes("kafka") || label.includes("rabbit") || label.includes("queue");
}

function isDatabase(node: Node): boolean {
  return node.type === "database" || nodeIcon(node) === "database" || nodeLabel(node).includes("db");
}

function isCache(node: Node): boolean {
  const label = nodeLabel(node);
  return node.type === "cache" || nodeIcon(node) === "cache" || label.includes("redis") || label.includes("cache");
}

function isOrchestrator(node: Node): boolean {
  return nodeLabel(node).includes("orchestrator");
}

function isWorker(node: Node): boolean {
  return node.type === "worker" || nodeIcon(node) === "worker" || nodeLabel(node).includes("publisher") || nodeLabel(node).includes("worker");
}

function isSagaService(node: Node): boolean {
  const label = nodeLabel(node);
  if (label === "order") return true;
  return ["inventory", "payment", "shipping"].some((s) => label.includes(s));
}

function findEntryNodes(nodes: Node[], edges: Edge[]): Node[] {
  const hasIncoming = new Set(edges.map((e) => e.target));
  const clients = nodes.filter((n) => nodeLabel(n).includes("client"));
  if (clients.length) return clients;
  return nodes.filter((n) => !hasIncoming.has(n.id));
}

function getOutEdges(nodeId: string, edges: Edge[]): Edge[] {
  return edges.filter((e) => e.source === nodeId);
}


export async function simulateArchitecture(
  nodes: Node[],
  edges: Edge[],
  failedNodes: Set<string>,
  enabledPatterns: Set<ExplorerPattern>,
  callbacks: SimulationCallbacks
): Promise<ExplorerInsight[]> {
  const speed = callbacks.speed ?? 1;
  const insights: ExplorerInsight[] = [];
  const visited = new Set<string>();
  const entryNodes = findEntryNodes(nodes, edges);

  if (entryNodes.length === 0) {
    callbacks.onLog({ message: "No entry point found — add a Client or source node.", severity: "warning" });
    return insights;
  }

  callbacks.onLog({ message: "Starting traffic simulation…", severity: "info" });

  for (const entry of entryNodes) {
    await traverseNode(entry.id, nodes, edges, failedNodes, enabledPatterns, callbacks, speed, visited, insights, 0);
  }

  // Generate insights
  const kafkaNode = nodes.find((n) => nodeLabel(n).includes("kafka"));
  const dbNode = nodes.find((n) => isDatabase(n));
  const kafkaDown = kafkaNode && failedNodes.has(kafkaNode.id);

  if (kafkaDown && dbNode && !enabledPatterns.has("outbox")) {
    insights.push({
      title: "Events lost when Kafka is down",
      body: "Your order was saved but downstream services never received the event. The Outbox pattern writes events in the same DB transaction and publishes them when the broker recovers.",
      suggestedPattern: "outbox",
      labSlug: "outbox-pattern",
    });
  }

  if (kafkaDown && enabledPatterns.has("outbox")) {
    insights.push({
      title: "Outbox saved you",
      body: "Events were persisted to the outbox table. The publisher will retry delivery when Kafka recovers — no data lost.",
      suggestedPattern: "outbox",
      labSlug: "outbox-pattern",
    });
  }

  const hasFailedDownstream = [...failedNodes].some((id) => {
    const n = nodes.find((nd) => nd.id === id);
    return n && !isBroker(n);
  });

  if (hasFailedDownstream && !enabledPatterns.has("circuit-breaker")) {
    insights.push({
      title: "Cascading failure risk",
      body: "Calls continue hitting a failed service, wasting resources and slowing everything down. A circuit breaker fails fast when downstream is unhealthy.",
      suggestedPattern: "circuit-breaker",
      labSlug: "circuit-breakers",
    });
  }

  const cacheNode = nodes.find((n) => isCache(n));
  const cacheDown = cacheNode && failedNodes.has(cacheNode.id);
  if (cacheDown) {
    insights.push({
      title: "Cache unavailable — thundering herd",
      body: "Every request falls through to the database. Consider stale-while-revalidate, circuit breaking the cache path, or graceful degradation.",
      labSlug: "rate-limiting",
    });
  }

  const sagaServices = nodes.filter((n) => isSagaService(n));
  const failedSaga = sagaServices.find((n) => failedNodes.has(n.id));
  const orchNode = nodes.find((n) => isOrchestrator(n));
  if (failedSaga && orchNode) {
    insights.push({
      title: "Partial saga state detected",
      body: `${(failedSaga.data as { label: string }).label} failed mid-flow. Without compensating transactions, Order/Inventory/Payment may remain committed while downstream never completes.`,
      labSlug: "saga-pattern",
    });
  }

  callbacks.onLog({ message: "Simulation complete.", severity: "info" });
  return insights;
}

async function traverseNode(
  nodeId: string,
  nodes: Node[],
  edges: Edge[],
  failedNodes: Set<string>,
  enabledPatterns: Set<ExplorerPattern>,
  callbacks: SimulationCallbacks,
  speed: number,
  visited: Set<string>,
  insights: ExplorerInsight[],
  depth: number
): Promise<boolean> {
  if (depth > 12) return false;

  const node = nodes.find((n) => n.id === nodeId);
  if (!node) return false;

  const label = (node.data as { label: string }).label;
  const isFailed = failedNodes.has(nodeId);

  callbacks.onNodeState(nodeId, { status: "processing", pulse: true });
  callbacks.onLog({ message: `Processing: ${label}`, nodeId, severity: "info" });
  await delay(350 / speed);

  if (isFailed) {
    callbacks.onNodeState(nodeId, { status: "error", badge: "DOWN" });
    callbacks.onLog({ message: `${label} is unavailable — request failed`, nodeId, severity: "error" });

    if (enabledPatterns.has("circuit-breaker") && !isBroker(node)) {
      callbacks.onLog({ message: `Circuit breaker open — failing fast, not retrying ${label}`, severity: "warning" });
    }
    if (enabledPatterns.has("retry-policy")) {
      callbacks.onLog({ message: `Retry policy: backing off before retry…`, severity: "warning" });
      await delay(500 / speed);
      callbacks.onLog({ message: `Retry failed — ${label} still down`, nodeId, severity: "error" });
    }
    return false;
  }

  if (isCache(node)) {
    callbacks.onNodeState(nodeId, { status: "success", badge: "HIT" });
    callbacks.onLog({ message: `Cache hit on ${label} — fast path`, nodeId, severity: "success" });
    return true;
  }

  // Idempotency at API nodes
  if (enabledPatterns.has("idempotency") && (nodeLabel(node).includes("api") || nodeIcon(node) === "api")) {
    if (visited.has(nodeId)) {
      callbacks.onLog({ message: `Idempotency: duplicate request — returning cached response`, nodeId, severity: "warning" });
      callbacks.onNodeState(nodeId, { status: "success", badge: "cached" });
      return true;
    }
    visited.add(nodeId);
  }

  // Distributed lock on workers
  if (enabledPatterns.has("distributed-lock") && isWorker(node)) {
    callbacks.onNodeState(nodeId, { status: "locked", badge: "LOCK" });
    callbacks.onLog({ message: `Distributed lock acquired — exclusive execution`, nodeId, severity: "info" });
    await delay(200 / speed);
  }

  // Outbox on database
  if (enabledPatterns.has("outbox") && isDatabase(node)) {
    callbacks.onNodeState(nodeId, { status: "success", badge: "OUTBOX" });
    callbacks.onLog({ message: `Transaction committed — order + outbox event saved atomically`, nodeId, severity: "success" });
  } else if (isDatabase(node)) {
    callbacks.onLog({ message: `Data persisted to ${label}`, nodeId, severity: "success" });
  }

  callbacks.onNodeState(nodeId, { status: "success" });
  await delay(200 / speed);

  const outEdges = getOutEdges(nodeId, edges);
  if (outEdges.length === 0) {
    callbacks.onLog({ message: `${label} — end of path`, nodeId, severity: "info" });
    return true;
  }

  // Cache layer — try cache first when API has cache edge
  if (isOrchestrator(node)) {
    callbacks.onNodeState(nodeId, { status: "processing", badge: "SAGA" });
    callbacks.onLog({ message: `Orchestrator starting saga transaction`, nodeId, severity: "info" });
    const completed: Node[] = [];
    let sagaFailed = false;

    for (const edge of outEdges) {
      const target = nodes.find((n) => n.id === edge.target);
      if (!target) continue;

      callbacks.onEdgeActive(edge.id, true);
      await delay(250 / speed);

      const ok = await traverseNode(
        edge.target, nodes, edges, failedNodes, enabledPatterns,
        callbacks, speed, visited, insights, depth + 1
      );
      callbacks.onEdgeActive(edge.id, false);

      if (ok) {
        completed.push(target);
      } else {
        sagaFailed = true;
        callbacks.onLog({
          message: `Saga step failed at ${(target.data as { label: string }).label}`,
          severity: "error",
        });
        break;
      }
    }

    if (sagaFailed && completed.length > 0) {
      callbacks.onLog({ message: `Compensating ${completed.length} completed step(s)…`, severity: "warning" });
      for (const svc of [...completed].reverse()) {
        callbacks.onNodeState(svc.id, { status: "processing", badge: "UNDO" });
        callbacks.onLog({
          message: `Compensating: rollback ${(svc.data as { label: string }).label}`,
          nodeId: svc.id,
          severity: "warning",
        });
        await delay(300 / speed);
        callbacks.onNodeState(svc.id, { status: "idle", badge: "rolled back" });
      }
      callbacks.onNodeState(nodeId, { status: "error", badge: "ABORT" });
      return false;
    }

    callbacks.onNodeState(nodeId, { status: sagaFailed ? "error" : "success", pulse: false });
    return !sagaFailed;
  }

  let anySuccess = false;
  const sortedEdges = [...outEdges].sort((a, b) => {
    const ta = nodes.find((n) => n.id === a.target);
    const tb = nodes.find((n) => n.id === b.target);
    const aScore = ta && isCache(ta) ? 0 : ta && isDatabase(ta) ? 2 : 1;
    const bScore = tb && isCache(tb) ? 0 : tb && isDatabase(tb) ? 2 : 1;
    return aScore - bScore;
  });

  for (const edge of sortedEdges) {
    const target = nodes.find((n) => n.id === edge.target);
    if (!target) continue;

    callbacks.onEdgeActive(edge.id, true);
    callbacks.onLog({
      message: `${label} → ${(target.data as { label: string }).label}`,
      edgeId: edge.id,
      severity: "info",
    });
    await delay(300 / speed);

    const targetFailed = failedNodes.has(edge.target);
    const targetIsBroker = isBroker(target);

    // Circuit breaker: don't call known-failed downstream
    if (enabledPatterns.has("circuit-breaker") && targetFailed && !targetIsBroker) {
      callbacks.onLog({
        message: `Circuit breaker: skipping call to ${(target.data as { label: string }).label} (open circuit)`,
        severity: "warning",
      });
      callbacks.onEdgeActive(edge.id, false);
      continue;
    }

    // Kafka/broker down without outbox
    if (targetFailed && targetIsBroker && !enabledPatterns.has("outbox")) {
      callbacks.onNodeState(edge.target, { status: "error", badge: "DOWN" });
      callbacks.onLog({
        message: `Publish to ${(target.data as { label: string }).label} FAILED — event lost!`,
        edgeId: edge.id,
        severity: "error",
      });
      callbacks.onEdgeActive(edge.id, false);
      continue;
    }

    // Kafka down WITH outbox — publisher retries later
    if (targetFailed && targetIsBroker && enabledPatterns.has("outbox")) {
      callbacks.onLog({
        message: `Broker down — outbox publisher will retry later`,
        severity: "warning",
      });
      callbacks.onEdgeActive(edge.id, false);
      anySuccess = true;
      continue;
    }

    const ok = await traverseNode(
      edge.target, nodes, edges, failedNodes, enabledPatterns,
      callbacks, speed, visited, insights, depth + 1
    );
    callbacks.onEdgeActive(edge.id, false);
    if (ok) {
      anySuccess = true;
      if (target && isCache(target)) break; // cache hit — skip DB fallback
    }
  }

  callbacks.onNodeState(nodeId, { status: anySuccess ? "success" : "error", pulse: false });
  return anySuccess;
}

export function resetNodeStates(nodes: Node[]): Record<string, NodeVisualState> {
  const states: Record<string, NodeVisualState> = {};
  for (const n of nodes) {
    states[n.id] = { status: "idle" };
  }
  return states;
}
