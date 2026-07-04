"use client";

import { useComparisonSnapshots } from "@/stores/simulation-store";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import type { ComparisonMetric } from "@/types/lab";

function MetricRow({ metric }: { metric: ComparisonMetric }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-2 border-b border-border-subtle last:border-0 text-sm">
      <span className="text-muted-foreground">{metric.label}</span>
      <span className="font-mono text-center">{metric.before}</span>
      <span className={`font-mono text-center flex items-center justify-center gap-1 ${metric.success === false ? "text-danger" : metric.success === true ? "text-success" : ""}`}>
        {metric.after ?? "—"}
        {metric.success === true && <CheckCircle2 className="h-3.5 w-3.5" />}
        {metric.success === false && <XCircle className="h-3.5 w-3.5" />}
      </span>
    </div>
  );
}

export function ComparisonPanel() {
  const snapshots = useComparisonSnapshots();

  const without = [...snapshots].reverse().find((s) => !s.patternEnabled);
  const withPattern = [...snapshots].reverse().find((s) => s.patternEnabled);

  if (!without && !withPattern) {
    return (
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-medium mb-1">Before / After</h3>
        <p className="text-xs text-muted-foreground">Run without the pattern, then enable it and run again to compare.</p>
      </div>
    );
  }

  const metrics = withPattern?.metrics ?? without?.metrics ?? [];

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Before / After</h3>
        {without && withPattern && (
          <Badge variant={withPattern.success ? "success" : "warning"}>
            {withPattern.success ? "Pattern works" : "Review results"}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs font-medium text-muted-foreground pb-1 border-b border-border">
        <span>Metric</span>
        <span className="text-center flex items-center justify-center gap-1">
          Without <XCircle className="h-3 w-3 text-danger/70" />
        </span>
        <span className="text-center flex items-center justify-center gap-1">
          With <CheckCircle2 className="h-3 w-3 text-success/70" />
        </span>
      </div>

      {metrics.map((m) => (
        <MetricRow
          key={m.label}
          metric={{
            ...m,
            before: without?.metrics.find((x) => x.label === m.label)?.before ?? m.before,
            after: withPattern?.metrics.find((x) => x.label === m.label)?.after ?? m.after,
            success: withPattern?.metrics.find((x) => x.label === m.label)?.success,
          }}
        />
      ))}

      {without && withPattern && (
        <div className="flex items-center justify-center gap-2 pt-2 text-xs text-muted-foreground">
          <span className="text-danger">Broken</span>
          <ArrowRight className="h-3 w-3" />
          <span className="text-success">Fixed</span>
        </div>
      )}
    </div>
  );
}
