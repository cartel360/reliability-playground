"use client";

import { ExternalLink, AlertTriangle, Building2, BookOpen } from "lucide-react";
import type { LabLearningContent } from "@/types/lab";
import { getBlogUrl, getBlogTitle } from "@/lib/blog-links";

interface ProductionCardsProps {
  content: LabLearningContent;
  labSlug: string;
}

export function ProductionCards({ content, labSlug }: ProductionCardsProps) {
  const blogUrl = getBlogUrl(labSlug);
  const blogTitle = getBlogTitle(labSlug);

  return (
    <div className="space-y-3">
      {content.productionScenarios?.map((scenario) => (
        <div key={scenario.title} className="rounded-lg border border-border bg-card p-3 space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Building2 className="h-3.5 w-3.5 text-accent" />
            {scenario.title}
            {scenario.company && (
              <span className="text-xs text-muted-foreground font-normal">— {scenario.company}</span>
            )}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{scenario.description}</p>
        </div>
      ))}

      {content.commonMistakes.length > 0 && (
        <div className="rounded-lg border border-danger/20 bg-danger/5 p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-danger">
            <AlertTriangle className="h-3.5 w-3.5" />
            Common Mistakes
          </div>
          <ul className="space-y-1">
            {content.commonMistakes.map((m) => (
              <li key={m} className="text-xs text-muted-foreground">• {m}</li>
            ))}
          </ul>
        </div>
      )}

      <a
        href={blogUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 rounded-lg border border-accent/20 bg-accent-muted/30 p-3 text-sm text-accent hover:bg-accent-muted/50 transition-colors"
      >
        <BookOpen className="h-4 w-4 shrink-0" />
        <span className="flex-1 leading-snug">{blogTitle}</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>

      {content.furtherReading.filter((l) => l.url !== blogUrl).map((link) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-accent transition-colors"
        >
          {link.title}
          <ExternalLink className="h-3 w-3" />
        </a>
      ))}
    </div>
  );
}
