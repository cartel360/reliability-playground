"use client";

import { Badge } from "@/components/ui/badge";
import { useSimulationStore } from "@/stores/simulation-store";
import type { LabParameter } from "@/types/lab";

interface ParameterControlsProps {
  parameters: LabParameter[];
}

export function ParameterControls({ parameters }: ParameterControlsProps) {
  const state = useSimulationStore((s) => s.state);
  const setParameter = useSimulationStore((s) => s.setParameter);

  if (!state || parameters.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <h3 className="text-sm font-medium">Sandbox Parameters</h3>
      {parameters.map((param) => {
        const value = state.custom[param.customKey] ?? param.defaultValue;

        if (param.type === "select" && param.options) {
          return (
            <div key={param.id} className="space-y-1.5">
              <label className="text-xs text-muted-foreground">{param.label}</label>
              <select
                value={String(value)}
                onChange={(e) => setParameter(param.customKey, e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              >
                {param.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          );
        }

        return (
          <div key={param.id} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs text-muted-foreground">{param.label}</label>
              <Badge variant="outline">{String(value)}</Badge>
            </div>
            <input
              type="range"
              min={param.min ?? 1}
              max={param.max ?? 10}
              step={param.step ?? 1}
              value={Number(value)}
              onChange={(e) => setParameter(param.customKey, Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
        );
      })}
    </div>
  );
}
