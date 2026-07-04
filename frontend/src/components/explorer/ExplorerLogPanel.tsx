"use client";

import { cn, formatTimestamp } from "@/lib/utils";
import { useExplorerStore } from "@/stores/explorer-store";
import Link from "next/link";
import { Lightbulb, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const severityColors = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  error: "text-danger",
};

export function ExplorerLogPanel() {
  const logs = useExplorerStore((s) => s.logs);
  const insights = useExplorerStore((s) => s.insights);
  const simulating = useExplorerStore((s) => s.simulating);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border-subtle shrink-0">
        <span className="text-sm font-medium">Simulation Log</span>
        {simulating && <Badge variant="info">Running…</Badge>}
      </div>

      {insights.length > 0 && (
        <div className="p-3 border-b border-border-subtle space-y-2 shrink-0 max-h-40 overflow-auto">
          {insights.map((insight) => (
            <div key={insight.title} className="rounded-lg border border-accent/20 bg-accent-muted/20 p-3 space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Lightbulb className="h-3.5 w-3.5 text-warning" />
                {insight.title}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{insight.body}</p>
              {insight.labSlug && (
                <Link href={`/labs/${insight.labSlug}`}>
                  <Button variant="ghost" size="sm" className="h-7 text-xs px-2">
                    Open lab <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-auto p-3 font-mono text-xs space-y-0.5">
        {logs.length === 0 ? (
          <p className="text-muted-foreground text-center py-6 text-sm font-sans">
            Load a template, optionally inject failures, enable patterns, then Run.
          </p>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex gap-2 py-0.5 hover:bg-card-hover rounded px-1">
              <span className="text-muted-foreground shrink-0">{formatTimestamp(log.timestamp)}</span>
              <span className={cn("shrink-0 uppercase", severityColors[log.severity])}>{log.severity.slice(0, 4)}</span>
              <span className="text-foreground">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
