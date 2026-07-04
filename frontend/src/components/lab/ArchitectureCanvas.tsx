"use client";

import { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ServiceNode } from "./ServiceNode";
import { AnimatedEdge } from "./AnimatedEdge";
import { useSimulationStore, useNodeStates, useActivePackets } from "@/stores/simulation-store";
import { useFlowTheme } from "@/lib/use-flow-theme";
import type { NodeVisualState } from "@/types/lab";

const nodeTypes = { service: ServiceNode, database: ServiceNode, cache: ServiceNode, broker: ServiceNode, worker: ServiceNode };
const edgeTypes = { animated: AnimatedEdge };
const IDLE_NODE_STATE: NodeVisualState = { status: "idle" };

interface ArchitectureCanvasProps {
  nodes: Node[];
  edges: Edge[];
}

export function ArchitectureCanvas({ nodes, edges }: ArchitectureCanvasProps) {
  const nodeStates = useNodeStates();
  const activePackets = useActivePackets();
  const patternEnabled = useSimulationStore((s) => s.state?.patternEnabled ?? false);
  const flowTheme = useFlowTheme();

  const activeEdgeIds = useMemo(
    () => new Set(activePackets.map((p) => p.edgeId).filter(Boolean)),
    [activePackets]
  );

  const enrichedNodes = useMemo(
    () =>
      nodes.map((node) => ({
        ...node,
        type: node.type ?? "service",
        data: {
          ...node.data,
          nodeState: nodeStates[node.id] ?? IDLE_NODE_STATE,
          pulse: activePackets.some((p) => p.sourceNode === node.id || p.targetNode === node.id),
        },
      })),
    [nodes, nodeStates, activePackets]
  );

  const visibleEdges = useMemo(
    () =>
      edges.map((edge) => ({
        ...edge,
        type: edge.type ?? "animated",
        hidden: edge.hidden !== undefined ? edge.hidden : false,
        style: {
          stroke: flowTheme.edgeStroke,
          strokeWidth: activeEdgeIds.has(edge.id) ? 3 : 2,
          ...edge.style,
          ...(patternEnabled && edge.id.startsWith("o-") && !edge.id.includes("broker") ? { opacity: 0.2 } : {}),
        },
        animated: activeEdgeIds.has(edge.id) || (edge.animated ?? patternEnabled),
      })),
    [edges, patternEnabled, flowTheme.edgeStroke, activeEdgeIds]
  );

  return (
    <div className="h-full w-full rounded-xl border border-border bg-background relative">
      <ReactFlow
        nodes={enrichedNodes}
        edges={visibleEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        className="bg-background"
      >
        <Background color={flowTheme.gridColor} gap={20} />
        <Controls className="!bg-card !border-border !shadow-lg [&>button]:!bg-card [&>button]:!border-border [&>button]:!text-foreground [&>button:hover]:!bg-card-hover" />
        <MiniMap
          className="!bg-card !border-border"
          nodeColor={flowTheme.nodeColor}
          maskColor={flowTheme.maskColor}
        />
      </ReactFlow>
      {activePackets.length > 0 && (
        <div className="absolute bottom-3 left-3 rounded-lg border border-border bg-card/90 px-2 py-1 text-[10px] font-mono text-accent backdrop-blur">
          {activePackets.length} request{activePackets.length !== 1 ? "s" : ""} in flight
        </div>
      )}
    </div>
  );
}
