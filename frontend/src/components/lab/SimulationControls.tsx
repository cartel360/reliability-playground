"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Play, RotateCcw, Zap, Shield, AlertTriangle, Loader2,
} from "lucide-react";
import { useSimulationStore } from "@/stores/simulation-store";
import type { LabPlugin } from "@/types/lab";

interface SimulationControlsProps {
  plugin: LabPlugin;
}

const statusLabels = {
  idle: "Ready",
  running: "Running…",
  paused: "Paused",
  completed: "Completed",
  failed: "Failed",
};

export function SimulationControls({ plugin }: SimulationControlsProps) {
  const state = useSimulationStore((s) => s.state);
  const runSimulation = useSimulationStore((s) => s.runSimulation);
  const setSpeed = useSimulationStore((s) => s.setSpeed);
  const reset = useSimulationStore((s) => s.reset);
  const togglePattern = useSimulationStore((s) => s.togglePattern);
  const injectFailure = useSimulationStore((s) => s.injectFailure);
  const executeAction = useSimulationStore((s) => s.executeAction);

  if (!state) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin mr-2" />
        Loading lab…
      </div>
    );
  }

  const actions = plugin.getActions();
  const primaryAction = actions.find((a) => a.id === plugin.primaryActionId) ?? actions[0];
  const isRunning = state.status === "running";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-muted-foreground">Simulation</h3>
          <Badge variant={isRunning ? "info" : state.status === "completed" ? "success" : "outline"}>
            {statusLabels[state.status]}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => runSimulation()}
            disabled={isRunning}
          >
            {isRunning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            Run
          </Button>
          <Button size="sm" variant="outline" onClick={reset} disabled={isRunning}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
        {primaryAction && (
          <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
            Run executes <span className="text-foreground">{primaryAction.label}</span>.
            Use Actions below for other scenarios.
          </p>
        )}
      </div>

      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">Actions</h3>
        <div className="flex flex-col gap-2">
          {actions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant={action.variant ?? "default"}
              disabled={isRunning || action.disabled?.(state)}
              onClick={() => executeAction(action.id)}
              className="justify-start"
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">Reliability Pattern</h3>
        <Button
          size="sm"
          variant={state.patternEnabled ? "success" : "outline"}
          onClick={() => togglePattern()}
          disabled={isRunning}
          className="w-full justify-start"
        >
          <Shield className="h-3.5 w-3.5" />
          {state.patternEnabled ? `${plugin.patternName} Enabled` : `Enable ${plugin.patternName}`}
        </Button>
      </div>

      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">Inject Failure</h3>
        <div className="flex flex-wrap gap-1.5">
          {plugin.availableFailures.map((failure) => (
            <button
              key={failure}
              onClick={() => injectFailure(failure)}
              disabled={isRunning}
              className={`rounded-md px-2 py-1 text-xs border transition-colors ${
                state.activeFailure === failure
                  ? "border-danger bg-danger/10 text-danger"
                  : "border-border text-muted-foreground hover:border-danger/50 hover:text-danger"
              }`}
            >
              <AlertTriangle className="inline h-3 w-3 mr-1" />
              {failure.replace(/([A-Z])/g, " $1").trim()}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">Speed</h3>
        <div className="flex items-center gap-3">
          <Zap className="h-4 w-4 text-muted-foreground" />
          <input
            type="range"
            min={0.25}
            max={3}
            step={0.25}
            value={state.speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="flex-1 accent-accent"
          />
          <Badge variant="outline">{state.speed}×</Badge>
        </div>
      </div>

      {state.activeFailure && (
        <div className="rounded-lg border border-danger/20 bg-danger/5 p-3">
          <div className="text-xs font-medium text-danger">Active Failure</div>
          <div className="text-sm text-muted-foreground mt-1">{state.activeFailure}</div>
        </div>
      )}
    </div>
  );
}
