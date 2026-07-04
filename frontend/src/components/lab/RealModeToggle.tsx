"use client";

import { Badge } from "@/components/ui/badge";
import { useSimulationStore } from "@/stores/simulation-store";
import { Radio } from "lucide-react";

export function RealModeToggle() {
  const realMode = useSimulationStore((s) => s.realMode);
  const toggleRealMode = useSimulationStore((s) => s.toggleRealMode);
  const sessionId = useSimulationStore((s) => s.sessionId);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium flex items-center gap-2">
          <Radio className="h-3.5 w-3.5" />
          Backend Sync
        </h3>
        <button
          onClick={toggleRealMode}
          className={`relative h-6 w-11 rounded-full transition-colors ${realMode ? "bg-accent" : "bg-border"}`}
          aria-label="Toggle real mode"
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${realMode ? "translate-x-5" : "translate-x-0.5"}`}
          />
        </button>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {realMode
          ? "Sessions and events sync to the ASP.NET API when available."
          : "Client-side simulation only (default)."}
      </p>
      {sessionId && realMode && (
        <Badge variant="outline" className="font-mono text-[10px]">
          Session: {sessionId.slice(0, 8)}…
        </Badge>
      )}
    </div>
  );
}
