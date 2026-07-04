"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useSimulationStore } from "@/stores/simulation-store";
import { CheckCircle2, XCircle } from "lucide-react";
import type { LabQuiz } from "@/types/lab";

interface QuizCheckpointProps {
  quiz: LabQuiz;
  onComplete?: () => void;
}

export function QuizCheckpoint({ quiz, onComplete }: QuizCheckpointProps) {
  const answer = useSimulationStore((s) => s.quizAnswers[quiz.id]);
  const setQuizAnswer = useSimulationStore((s) => s.setQuizAnswer);
  const advanceGuidedStep = useSimulationStore((s) => s.advanceGuidedStep);
  const submitted = answer !== undefined;
  const isCorrect = answer === quiz.correctIndex;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <h3 className="text-sm font-medium">Quick Check</h3>
      <p className="text-sm leading-relaxed">{quiz.question}</p>

      <div className="space-y-2">
        {quiz.options.map((option, i) => (
          <button
            key={option}
            disabled={submitted}
            onClick={() => setQuizAnswer(quiz.id, i)}
            className={cn(
              "w-full text-left rounded-lg border px-3 py-2 text-sm transition-colors",
              !submitted && answer !== i && "border-border hover:border-accent/50",
              !submitted && answer === i && "border-accent bg-accent-muted",
              submitted && i === quiz.correctIndex && "border-success bg-success/10 text-success",
              submitted && answer === i && i !== quiz.correctIndex && "border-danger bg-danger/10 text-danger"
            )}
          >
            {option}
          </button>
        ))}
      </div>

      {submitted && (
        <div className="space-y-2">
          <div className={cn("flex items-center gap-2 text-sm font-medium", isCorrect ? "text-success" : "text-danger")}>
            {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {isCorrect ? "Correct!" : "Not quite."}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{quiz.explanation}</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onComplete?.();
              advanceGuidedStep();
            }}
          >
            Continue
          </Button>
        </div>
      )}
    </div>
  );
}
