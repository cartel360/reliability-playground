"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { GripHorizontal } from "lucide-react";

const DEFAULT_HEIGHT = 280;
const MIN_HEIGHT = 180;
const MAX_HEIGHT_RATIO = 0.65;

interface ResizableBottomPanelProps {
  children: ReactNode;
  className?: string;
}

export function ResizableBottomPanel({ children, className }: ResizableBottomPanelProps) {
  const [height, setHeight] = useState(DEFAULT_HEIGHT);
  const dragging = useRef(false);
  const startY = useRef(0);
  const startHeight = useRef(0);

  const clampHeight = useCallback((value: number) => {
    const max = typeof window !== "undefined"
      ? Math.floor(window.innerHeight * MAX_HEIGHT_RATIO)
      : 600;
    return Math.min(max, Math.max(MIN_HEIGHT, value));
  }, []);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      const delta = startY.current - e.clientY;
      setHeight(clampHeight(startHeight.current + delta));
    };

    const onMouseUp = () => {
      if (!dragging.current) return;
      dragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [clampHeight]);

  const onResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    startY.current = e.clientY;
    startHeight.current = height;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  };

  return (
    <div
      className={cn("shrink-0 flex flex-col min-h-0 rounded-xl border border-border overflow-hidden bg-card", className)}
      style={{ height }}
    >
      <button
        type="button"
        aria-label="Drag to resize panel"
        onMouseDown={onResizeStart}
        className="group flex h-2.5 w-full shrink-0 cursor-row-resize items-center justify-center border-b border-border-subtle bg-card-hover/50 transition-colors hover:bg-card-hover"
      >
        <GripHorizontal className="h-3 w-3 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
      </button>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}
