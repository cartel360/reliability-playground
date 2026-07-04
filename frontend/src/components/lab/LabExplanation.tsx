"use client";

import { Badge } from "@/components/ui/badge";
import { useSimulationStore } from "@/stores/simulation-store";
import { ProductionCards } from "@/components/lab/ProductionCards";
import { AlertCircle, Wrench, Lightbulb } from "lucide-react";
import type { LabPlugin } from "@/types/lab";

interface LabExplanationProps {
  plugin: LabPlugin;
}

export function LabExplanation({ plugin }: LabExplanationProps) {
  const state = useSimulationStore((s) => s.state);
  const learning = state ? plugin.getLearningContent(state) : null;

  return (
    <div className="flex flex-col gap-5 overflow-auto h-full">
      <div>
        <Badge variant="outline" className="mb-3">{plugin.category}</Badge>
        <h1 className="text-xl font-semibold tracking-tight">{plugin.title}</h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{plugin.description}</p>
      </div>

      <section>
        <h2 className="text-sm font-medium flex items-center gap-2 mb-2">
          <AlertCircle className="h-4 w-4 text-warning" />
          Problem
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{plugin.problemStatement}</p>
      </section>

      <section>
        <h2 className="text-sm font-medium flex items-center gap-2 mb-2">
          <Wrench className="h-4 w-4 text-accent" />
          Pattern: {plugin.patternName}
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{plugin.patternDescription}</p>
      </section>

      {learning && state && state.events.length > 0 && (
        <section className="rounded-xl border border-border bg-card-hover p-4 space-y-3">
          <h2 className="text-sm font-medium flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-warning" />
            Learning Mode
          </h2>
          <div>
            <h3 className="text-xs font-medium text-muted-foreground mb-1">What happened?</h3>
            <p className="text-sm leading-relaxed">{learning.whatHappened}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium text-muted-foreground mb-1">Why did it happen?</h3>
            <p className="text-sm leading-relaxed">{learning.whyItHappened}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium text-muted-foreground mb-1">How can it be fixed?</h3>
            <p className="text-sm leading-relaxed">{learning.howToFix}</p>
          </div>
        </section>
      )}

      {learning && <ProductionCards content={learning} labSlug={plugin.slug} />}
    </div>
  );
}
