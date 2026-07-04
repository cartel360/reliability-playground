"use client";

import { useExplorerStore } from "@/stores/explorer-store";
import { explorerScenarios, type ExplorerScenario } from "@/lib/explorer-scenarios";
import { Target, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ExplorerScenarioBannerProps {
  activeScenario: ExplorerScenario | null;
  onDismiss: () => void;
}

export function ExplorerScenarioBanner({ activeScenario, onDismiss }: ExplorerScenarioBannerProps) {
  const simulating = useExplorerStore((s) => s.simulating);

  if (!activeScenario) return null;

  return (
    <div className="shrink-0 rounded-xl border border-accent/30 bg-accent-muted/15 px-4 py-3 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Target className="h-4 w-4 text-accent" />
          Challenge: {activeScenario.title}
        </div>
        <Button variant="ghost" size="sm" className="h-7 text-xs shrink-0" onClick={onDismiss}>
          Dismiss
        </Button>
      </div>
      <ol className="space-y-1">
        {activeScenario.steps.map((step, i) => (
          <li key={step} className="flex items-start gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="h-5 w-5 p-0 justify-center shrink-0 text-[10px]">
              {i + 1}
            </Badge>
            <span className="leading-relaxed">{step}</span>
          </li>
        ))}
      </ol>
      {!simulating && (
        <p className="text-[11px] text-muted-foreground flex items-center gap-1">
          <ChevronRight className="h-3 w-3" /> Hit Run when ready
        </p>
      )}
    </div>
  );
}

export function getScenariosForTemplate(templateId: string) {
  return explorerScenarios.filter((s) => s.templateId === templateId);
}
