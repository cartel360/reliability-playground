"use client";

import { useState } from "react";
import { cn, formatTimestamp } from "@/lib/utils";
import { useSimulationEvents, useSimulationTimeline, useSimulationMetrics } from "@/stores/simulation-store";
import { useFlowTheme } from "@/lib/use-flow-theme";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";

type Tab = "timeline" | "logs" | "metrics";

const severityColors = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  error: "text-danger",
};

export function BottomPanel() {
  const [tab, setTab] = useState<Tab>("logs");
  const events = useSimulationEvents();
  const timeline = useSimulationTimeline();
  const metrics = useSimulationMetrics();
  const { chart } = useFlowTheme();

  const tabs: { id: Tab; label: string }[] = [
    { id: "timeline", label: "Timeline" },
    { id: "logs", label: "Logs" },
    { id: "metrics", label: "Metrics" },
  ];

  const metricEntries = Object.entries(metrics).filter(([, data]) => data.length > 0);

  return (
    <div className="flex flex-col h-full bg-card">
      <div className="flex items-center gap-1 px-4 border-b border-border-subtle shrink-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "px-3 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px",
              tab === t.id
                ? "border-accent text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
            {t.id === "logs" && events.length > 0 && (
              <span className="ml-1.5 text-muted-foreground">({events.length})</span>
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-4">
        {tab === "logs" && (
          <div className="space-y-1 font-mono text-xs">
            {events.length === 0 ? (
              <div className="text-muted-foreground py-4 text-center space-y-1">
                <p>No logs yet.</p>
                <p className="text-xs">Click <span className="text-foreground">Run</span> or an Action to start the simulation.</p>
              </div>
            ) : (
              events.map((event) => (
                <div key={event.id} className="flex gap-3 py-1 hover:bg-card-hover rounded px-2">
                  <span className="text-muted-foreground shrink-0">{formatTimestamp(event.timestamp)}</span>
                  <span className={severityColors[event.severity]}>[{event.type}]</span>
                  <span className="text-foreground">{event.message}</span>
                  {event.sourceNode && (
                    <span className="text-muted-foreground ml-auto shrink-0">
                      {event.sourceNode}{event.targetNode ? ` → ${event.targetNode}` : ""}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "timeline" && (
          <div className="space-y-3">
            {timeline.length === 0 ? (
              <div className="text-muted-foreground py-4 text-center text-sm">No timeline events yet</div>
            ) : (
              timeline.map((entry, i) => (
                <div key={entry.id} className="flex items-center gap-3">
                  <div className={cn(
                    "h-2.5 w-2.5 rounded-full shrink-0",
                    entry.status === "completed" && "bg-success",
                    entry.status === "failed" && "bg-danger",
                    entry.status === "active" && "bg-accent animate-pulse",
                    entry.status === "pending" && "bg-muted"
                  )} />
                  {i < timeline.length - 1 && (
                    <div className="absolute left-[21px] mt-6 h-6 w-px bg-border" />
                  )}
                  <div className="flex-1">
                    <div className="text-sm">{entry.label}</div>
                    <div className="text-xs text-muted-foreground">{formatTimestamp(entry.timestamp)}</div>
                  </div>
                  <span className={cn(
                    "text-xs capitalize",
                    entry.status === "failed" ? "text-danger" : "text-muted-foreground"
                  )}>
                    {entry.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "metrics" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
            {metricEntries.length === 0 ? (
              <div className="text-muted-foreground py-4 text-center text-sm col-span-2">No metrics yet</div>
            ) : (
              metricEntries.map(([key, data]) => (
                <div key={key} className="rounded-lg border border-border p-3">
                  <div className="text-xs font-medium text-muted-foreground mb-2 capitalize">{key}</div>
                  <ResponsiveContainer width="100%" height={140}>
                    <LineChart data={data}>
                      <XAxis dataKey="time" tick={{ fontSize: 10, fill: chart.tick }} />
                      <YAxis tick={{ fontSize: 10, fill: chart.tick }} />
                      <Tooltip
                        contentStyle={{ background: chart.tooltipBg, border: `1px solid ${chart.tooltipBorder}`, borderRadius: 8 }}
                        labelStyle={{ color: chart.tooltipText }}
                      />
                      <Line type="monotone" dataKey="value" stroke={chart.line} strokeWidth={2} dot={{ fill: chart.line }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
