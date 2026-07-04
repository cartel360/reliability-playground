"use client";

import { useCallback, useMemo } from "react";
import {
  ReactFlow, Background, Controls, addEdge,
  type Connection, type Node, type Edge, type NodeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ServiceNode } from "@/components/lab/ServiceNode";
import { ExplorerAnimatedEdge } from "@/components/explorer/ExplorerAnimatedEdge";
import { useExplorerStore } from "@/stores/explorer-store";
import { useFlowTheme } from "@/lib/use-flow-theme";

const nodeTypes = {
  service: ServiceNode,
  database: ServiceNode,
  cache: ServiceNode,
  broker: ServiceNode,
  worker: ServiceNode,
};

const edgeTypes = { animated: ExplorerAnimatedEdge };

interface ExplorerCanvasProps {
  nodes: Node[];
  edges: Edge[];
  onNodesChange: ReturnType<typeof import("@xyflow/react").useNodesState>[2];
  onEdgesChange: ReturnType<typeof import("@xyflow/react").useEdgesState>[2];
  onConnect: (connection: Connection) => void;
}

export function ExplorerCanvas({
  nodes, edges, onNodesChange, onEdgesChange, onConnect,
}: ExplorerCanvasProps) {
  const flowTheme = useFlowTheme();
  const nodeStates = useExplorerStore((s) => s.nodeStates);
  const activeEdges = useExplorerStore((s) => s.activeEdges);
  const failedNodes = useExplorerStore((s) => s.failedNodes);
  const setSelectedNode = useExplorerStore((s) => s.setSelectedNode);
  const toggleFailedNode = useExplorerStore((s) => s.toggleFailedNode);

  const enrichedNodes = useMemo(
    () =>
      nodes.map((node) => ({
        ...node,
        type: node.type ?? "service",
        selected: false,
        data: {
          ...node.data,
          nodeState: {
            status: failedNodes.has(node.id)
              ? "error" as const
              : (nodeStates[node.id]?.status ?? "idle"),
            badge: failedNodes.has(node.id)
              ? "DOWN"
              : nodeStates[node.id]?.badge,
            label: nodeStates[node.id]?.label,
            pulse: nodeStates[node.id]?.pulse,
          },
        },
      })),
    [nodes, nodeStates, failedNodes]
  );

  const enrichedEdges = useMemo(
    () =>
      edges.map((edge) => {
        const targetFailed = failedNodes.has(edge.target);
        return {
          ...edge,
          type: "animated",
          data: { active: activeEdges.has(edge.id), failed: targetFailed },
          animated: activeEdges.has(edge.id),
          style: {
            stroke: targetFailed ? "var(--color-danger)" : flowTheme.edgeStroke,
            strokeWidth: activeEdges.has(edge.id) ? 3 : 2,
            opacity: targetFailed ? 0.35 : 1,
          },
        };
      }),
    [edges, activeEdges, failedNodes, flowTheme.edgeStroke]
  );

  const onNodeClick: NodeMouseHandler = useCallback((_e, node) => {
    setSelectedNode(node.id);
  }, [setSelectedNode]);

  const onNodeDoubleClick: NodeMouseHandler = useCallback((_e, node) => {
    toggleFailedNode(node.id);
  }, [toggleFailedNode]);

  return (
    <div className="flex-1 rounded-xl border border-border overflow-hidden min-h-0">
      <ReactFlow
        nodes={enrichedNodes}
        edges={enrichedEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        className="bg-background"
      >
        <Background color={flowTheme.gridColor} gap={20} />
        <Controls className="!bg-card !border-border [&>button]:!bg-card [&>button]:!border-border [&>button]:!text-foreground" />
      </ReactFlow>
    </div>
  );
}
