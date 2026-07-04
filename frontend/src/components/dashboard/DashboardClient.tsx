"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAllLabPlugins } from "@/labs/registry";
import { loadProgress, type LocalProgress } from "@/lib/progress";
import { getBlogUrl, BLOG_BASE } from "@/lib/blog-links";
import {
  ArrowRight, CheckCircle2, Lock, Activity, BookOpen, TrendingUp, ExternalLink,
} from "lucide-react";

const roadmap = [
  { name: "Foundations", labs: ["idempotency", "race-conditions", "transactions", "isolation-levels"] },
  { name: "Reliability", labs: ["distributed-locks", "retry-policies", "circuit-breakers", "rate-limiting"] },
  { name: "Distributed Systems", labs: ["outbox-pattern", "saga-pattern", "cqrs", "event-driven"] },
  { name: "Messaging", labs: ["kafka", "rabbitmq", "dead-letter-queue", "event-replay"] },
  { name: "Scaling", labs: ["load-balancing", "read-replicas", "sharding", "caching"] },
];

export function DashboardClient() {
  const labs = getAllLabPlugins();
  const availableLabs = labs.filter((l) => l.isAvailable);
  const [progress, setProgress] = useState<LocalProgress>({ completedLabs: [], labAttempts: {} });

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const completedSet = new Set(progress.completedLabs);
  const completionPct = availableLabs.length
    ? Math.round((completedSet.size / availableLabs.length) * 100)
    : 0;

  const nextLab =
    availableLabs.find((l) => !completedSet.has(l.id)) ?? availableLabs[0];

  const recommendedSlug = progress.lastLabId
    ? labs.find((l) => l.id === progress.lastLabId && !completedSet.has(l.id))?.slug
    : nextLab?.slug;

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Mission Control</h1>
        <p className="text-muted-foreground max-w-2xl">
          Interactive simulations for backend reliability. Follow the guided lessons, break systems,
          enable patterns, and compare before/after results.
        </p>
        <a
          href={BLOG_BASE}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline"
        >
          Read the Beyond CRUD series on billyokeyo.dev
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Available Labs</CardDescription>
            <CardTitle className="text-3xl">{availableLabs.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{labs.length} total planned</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Completed</CardDescription>
            <CardTitle className="text-3xl">{completedSet.size}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{Object.values(progress.labAttempts).reduce((a, b) => a + b, 0)} total runs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Simulations</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <Activity className="h-6 w-6 text-accent" />
              Live
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Guided + sandbox modes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Progress</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-success" />
              {completionPct}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-1.5 rounded-full bg-border overflow-hidden">
              <div className="h-full bg-accent transition-all" style={{ width: `${completionPct}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {nextLab && (
        <Card className="border-accent/20 bg-accent-muted/30">
          <CardHeader>
            <Badge className="w-fit mb-2">{completedSet.has(nextLab.id) ? "Completed" : "Recommended"}</Badge>
            <CardTitle>{nextLab.title}</CardTitle>
            <CardDescription>{nextLab.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Link href={`/labs/${recommendedSlug ?? nextLab.slug}`}>
              <Button>
                {completedSet.has(nextLab.id) ? "Review Lab" : "Start Lab"} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href={getBlogUrl(nextLab.slug)} target="_blank" rel="noopener noreferrer">
              <Button variant="outline">Read Article <ExternalLink className="h-4 w-4" /></Button>
            </a>
          </CardContent>
        </Card>
      )}

      <section>
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-accent" />
          Learning Roadmap
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {roadmap.map((category) => (
            <Card key={category.name}>
              <CardHeader>
                <CardTitle className="text-base">{category.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {category.labs.map((slug) => {
                  const lab = labs.find((l) => l.slug === slug);
                  const available = lab?.isAvailable ?? false;
                  const done = lab ? completedSet.has(lab.id) : false;
                  return (
                    <div key={slug} className="flex items-center gap-2">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                      ) : available ? (
                        <div className="h-4 w-4 rounded-full border-2 border-muted shrink-0" />
                      ) : (
                        <Lock className="h-4 w-4 text-muted shrink-0" />
                      )}
                      {available && lab ? (
                        <Link href={`/labs/${lab.slug}`} className="text-sm hover:text-accent transition-colors">
                          {lab.title}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted">
                          {lab?.title ?? slug.replace(/-/g, " ")}
                        </span>
                      )}
                      {!available && <Badge variant="outline" className="ml-auto text-[10px]">Soon</Badge>}
                      {done && <Badge variant="success" className="ml-auto text-[10px]">Done</Badge>}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Available Labs</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {availableLabs.map((lab) => (
            <Link key={lab.id} href={`/labs/${lab.slug}`}>
              <Card className="h-full hover:border-accent/50 hover:bg-card-hover transition-all cursor-pointer group">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{lab.category}</Badge>
                    {completedSet.has(lab.id) && <Badge variant="success">Done</Badge>}
                  </div>
                  <CardTitle className="text-base mt-2">{lab.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{lab.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-muted-foreground">
                    Pattern: <span className="text-accent">{lab.patternName}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
