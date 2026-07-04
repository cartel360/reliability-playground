"use client";

import { useLayoutEffect } from "react";
import { notFound } from "next/navigation";
import { getLabPlugin } from "@/labs/registry";
import { useSimulationStore } from "@/stores/simulation-store";
import { ArchitectureCanvas } from "@/components/lab/ArchitectureCanvas";
import { LabExplanation } from "@/components/lab/LabExplanation";
import { SimulationControls } from "@/components/lab/SimulationControls";
import { BottomPanel } from "@/components/lab/BottomPanel";
import { ResizableBottomPanel } from "@/components/lab/ResizableBottomPanel";
import { GuidedFlow } from "@/components/lab/GuidedFlow";
import { ComparisonPanel } from "@/components/lab/ComparisonPanel";
import { QuizCheckpoint } from "@/components/lab/QuizCheckpoint";
import { ParameterControls } from "@/components/lab/ParameterControls";
import { RealModeToggle } from "@/components/lab/RealModeToggle";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

interface LabPageClientProps {
  slug: string;
}

export function LabPageClient({ slug }: LabPageClientProps) {
  const plugin = getLabPlugin(slug);
  const setPlugin = useSimulationStore((s) => s.setPlugin);
  const guidedStepIndex = useSimulationStore((s) => s.guidedStepIndex);

  useLayoutEffect(() => {
    if (plugin) setPlugin(plugin);
  }, [plugin, setPlugin]);

  if (!plugin) notFound();

  const steps = plugin.getGuidedSteps?.() ?? [];
  const currentStep = steps[guidedStepIndex];
  const quizzes = plugin.getQuizzes?.() ?? [];
  const activeQuiz = currentStep?.quizId
    ? quizzes.find((q) => q.id === currentStep.quizId)
    : null;
  const parameters = plugin.getParameters?.() ?? [];

  return (
    <div className="flex flex-col h-screen">
      <div className="flex items-center gap-3 px-4 py-2 border-b border-border-subtle">
        <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <span className="text-sm font-medium flex-1">{plugin.title}</span>
        <ThemeToggle />
      </div>

      <div className="flex flex-1 min-h-0">
        <aside className="w-80 shrink-0 border-r border-border p-4 overflow-auto space-y-4">
          <GuidedFlow plugin={plugin} />
          {activeQuiz && currentStep?.action === "quiz" && (
            <QuizCheckpoint quiz={activeQuiz} />
          )}
          <ComparisonPanel />
          <LabExplanation plugin={plugin} />
        </aside>

        <main className="flex-1 flex flex-col min-w-0 p-4 gap-3">
          <div className="flex-1 min-h-0">
            <ArchitectureCanvas nodes={plugin.getNodes()} edges={plugin.getEdges()} />
          </div>
          <ResizableBottomPanel>
            <BottomPanel />
          </ResizableBottomPanel>
        </main>

        <aside className="w-72 shrink-0 border-l border-border p-4 overflow-auto space-y-4">
          <SimulationControls plugin={plugin} />
          {parameters.length > 0 && <ParameterControls parameters={parameters} />}
          <RealModeToggle />
        </aside>
      </div>
    </div>
  );
}
