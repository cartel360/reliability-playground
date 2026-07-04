import { cn } from "@/lib/utils";
import { type HTMLAttributes } from "react";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "danger" | "info" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        {
          default: "bg-accent-muted text-accent",
          success: "bg-success/10 text-success",
          warning: "bg-warning/10 text-warning",
          danger: "bg-danger/10 text-danger",
          info: "bg-info/10 text-info",
          outline: "border border-border text-muted-foreground",
        }[variant],
        className
      )}
      {...props}
    />
  );
}
