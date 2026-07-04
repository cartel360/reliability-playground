"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { getBlogUrl } from "@/lib/blog-links";
import { CheckCircle2, XCircle, ArrowRight, Trophy } from "lucide-react";

const challenges = [
  {
    id: "double-charge",
    title: "Customers Charged Twice",
    scenario: "During a network timeout, your payment service retried the charge request. Customers were billed twice for the same order.",
    choices: ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
    correct: "Idempotency",
    explanation: "Duplicate charges happen when retries create new side effects. Idempotency keys ensure the same logical operation is processed only once.",
    labSlug: "idempotency",
  },
  {
    id: "partial-order",
    title: "Partial Order State",
    scenario: "An order was created and inventory reserved, but payment failed. The order remained in a broken state with inventory locked.",
    choices: ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
    correct: "Saga",
    explanation: "Distributed operations need compensating actions. A Saga orchestrates forward steps and rollback when any step fails.",
    labSlug: "saga-pattern",
  },
  {
    id: "lost-event",
    title: "Order Saved, Event Lost",
    scenario: "The order was persisted to the database but the Kafka publish failed. Downstream services never received the order event.",
    choices: ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
    correct: "Outbox",
    explanation: "The Outbox pattern atomically saves business data and outbound events in the same transaction, then reliably publishes them later.",
    labSlug: "outbox-pattern",
  },
  {
    id: "duplicate-invoice",
    title: "Invoices Generated Four Times",
    scenario: "Four application servers all ran the same scheduled billing job simultaneously, creating duplicate invoices.",
    choices: ["Transactions", "Outbox", "Saga", "Distributed Lock", "Idempotency", "Retry Policy"],
    correct: "Distributed Lock",
    explanation: "Only one instance should execute a critical scheduled job. A distributed lock ensures exclusive access across servers.",
    labSlug: "distributed-locks",
  },
];

export default function ChallengesPage() {
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const handleSubmit = (challengeId: string) => {
    setRevealed((r) => ({ ...r, [challengeId]: true }));
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-8 space-y-8">
      <section>
        <div className="flex items-center gap-3 mb-2">
          <Trophy className="h-6 w-6 text-warning" />
          <h1 className="text-2xl font-bold tracking-tight">Challenge Mode</h1>
        </div>
        <p className="text-muted-foreground">
          Real production incidents. Choose the right reliability pattern, then run the simulation to see why.
        </p>
      </section>

      {challenges.map((challenge) => {
        const answer = selected[challenge.id];
        const isRevealed = revealed[challenge.id];
        const isCorrect = answer === challenge.correct;

        return (
          <Card key={challenge.id}>
            <CardHeader>
              <CardTitle className="text-lg">{challenge.title}</CardTitle>
              <CardDescription className="leading-relaxed">{challenge.scenario}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {challenge.choices.map((choice) => (
                  <button
                    key={choice}
                    disabled={isRevealed}
                    onClick={() => setSelected((s) => ({ ...s, [challenge.id]: choice }))}
                    className={`rounded-lg px-3 py-2 text-sm border transition-colors ${
                      answer === choice
                        ? "border-accent bg-accent-muted text-accent"
                        : "border-border text-muted-foreground hover:border-accent/50"
                    } ${isRevealed && choice === challenge.correct ? "border-success bg-success/10 text-success" : ""}
                    ${isRevealed && answer === choice && !isCorrect ? "border-danger bg-danger/10 text-danger" : ""}`}
                  >
                    {choice}
                  </button>
                ))}
              </div>

              {!isRevealed ? (
                <Button
                  disabled={!answer}
                  onClick={() => handleSubmit(challenge.id)}
                >
                  Submit Answer
                </Button>
              ) : (
                <div className="space-y-3">
                  <div className={`flex items-center gap-2 text-sm font-medium ${isCorrect ? "text-success" : "text-danger"}`}>
                    {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {isCorrect ? "Correct!" : `Incorrect. The answer is ${challenge.correct}.`}
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{challenge.explanation}</p>
                  <Link href={`/labs/${challenge.labSlug}`}>
                    <Button variant="outline" size="sm">
                      Run Simulation <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <a href={getBlogUrl(challenge.labSlug)} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="sm">Read Article</Button>
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
