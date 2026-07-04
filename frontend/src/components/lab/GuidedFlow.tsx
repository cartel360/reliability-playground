"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSimulationStore } from "@/stores/simulation-store";
import { CheckCircle2, Circle, ChevronRight } from "lucide-react";
import type { LabPlugin } from "@/types/lab";

interface GuidedFlowProps {
  plugin: LabPlugin;
}

export function GuidedFlow({ plugin }: GuidedFlowProps) {
  const steps = plugin.getGuidedSteps?.() ?? [];
  const guidedStepIndex = useSimulationStore((s) => s.guidedStepIndex);
  const state = useSimulationStore((s) => s.state);
  const setGuidedStep = useSimulationStore((s) => s.setGuidedStep);
  const advanceGuidedStep = useSimulationStore((s) => s.advanceGuidedStep);
  const runSimulation = useSimulationStore((s) => s.runSimulation);
  const togglePattern = useSimulationStore((s) => s.togglePattern);
  const reset = useSimulationStore((s) => s.reset);

  if (steps.length === 0 || !state) return null;

  const current = steps[guidedStepIndex];
  const isComplete = current.isComplete?.(state) ?? false;

  const handleAction = () => {
    switch (current.action) {
      case "run":
        runSimulation();
        break;
      case "enable-pattern":
        if (!state.patternEnabled) togglePattern();
        advanceGuidedStep();
        break;
      case "reset":
        reset();
        advanceGuidedStep();
        break;
      case "compare":
        advanceGuidedStep();
        break;
      default:
        if (isComplete) advanceGuidedStep();
        else advanceGuidedStep();
    }
  };

  return (
    <div className="rounded-xl border border-accent/20 bg-accent-muted/20 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Guided Lesson</h3>
        <Badge variant="outline">
          Step {guidedStepIndex + 1} / {steps.length}
        </Badge>
      </div>

      <div className="flex gap-1">
        {steps.map((step, i) => (
          <button
            key={step.id}
            onClick={() => setGuidedStep(i)}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i < guidedStepIndex ? "bg-success" : i === guidedStepIndex ? "bg-accent" : "bg-border"
            )}
            aria-label={`Step ${i + 1}: ${step.title}`}
          />
        ))}
      </div>

      <div>
        <div className="flex items-center gap-2 mb-1">
          {isComplete ? (
            <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
          ) : (
            <Circle className="h-4 w-4 text-accent shrink-0" />
          )}
          <span className="text-sm font-medium">{current.title}</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed pl-6">{current.instruction}</p>
      </div>

      {current.action !== "read" && current.action !== "quiz" && (
        <Button size="sm" onClick={handleAction} disabled={state.status === "running"} className="w-full">
          {current.action === "run" && "Run Simulation"}
          {current.action === "enable-pattern" && "Enable Pattern"}
          {current.action === "reset" && "Reset & Continue"}
          {current.action === "compare" && "View Comparison"}
          {current.action === "custom" && (isComplete ? "Continue" : "Next")}
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      )}

      {current.action === "read" && (
        <Button size="sm" variant="outline" onClick={advanceGuidedStep} className="w-full">
          Continue <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
