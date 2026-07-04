"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "@/lib/utils";
import {
  Server, Database, HardDrive, Radio, Cog, Users, Layers,
} from "lucide-react";
import type { NodeVisualState } from "@/types/lab";

const icons: Record<string, React.ComponentType<{ className?: string }>> = {
  api: Server,
  database: Database,
  cache: HardDrive,
  broker: Radio,
  kafka: Radio,
  worker: Cog,
  client: Users,
  queue: Layers,
};

const statusColors: Record<NodeVisualState["status"], string> = {
  idle: "border-border",
  active: "border-accent shadow-lg shadow-accent/30",
  success: "border-success shadow-lg shadow-success/20",
  error: "border-danger shadow-lg shadow-danger/30",
  locked: "border-warning shadow-lg shadow-warning/30",
  processing: "border-info shadow-lg shadow-info/20",
};

interface ServiceNodeData {
  label: string;
  icon?: string;
  nodeState?: NodeVisualState;
}

function ServiceNodeComponent({ data, selected }: NodeProps) {
  const nodeData = data as unknown as ServiceNodeData;
  const Icon = icons[nodeData.icon ?? "api"] ?? Server;
  const state = nodeData.nodeState ?? { status: "idle" as const };

  return (
    <div
      className={cn(
        "relative min-w-[140px] rounded-xl border-2 bg-card px-4 py-3 transition-all duration-300",
        statusColors[state.status],
        state.pulse && "animate-pulse",
        selected && "ring-2 ring-accent"
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-accent !w-2 !h-2 !border-0" />
      <div className="flex items-center gap-2">
        <div className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          state.status === "error" ? "bg-danger/10 text-danger" :
          state.status === "success" ? "bg-success/10 text-success" :
          state.status === "locked" ? "bg-warning/10 text-warning" :
          "bg-accent-muted text-accent"
        )}>
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <div className="text-sm font-medium">{nodeData.label}</div>
          {state.label && (
            <div className="text-xs text-muted-foreground font-mono">{state.label}</div>
          )}
        </div>
      </div>
      {state.badge && (
        <div className="absolute -top-2 -right-2 rounded-full bg-card border border-border px-2 py-0.5 text-[10px] font-mono font-medium text-accent">
          {state.badge}
        </div>
      )}
      <Handle type="source" position={Position.Right} className="!bg-accent !w-2 !h-2 !border-0" />
    </div>
  );
}

export const ServiceNode = memo(ServiceNodeComponent);
