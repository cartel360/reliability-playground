"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const themes = {
  light: {
    edgeStroke: "#4f46e5",
    gridColor: "#e4e4e7",
    nodeColor: "#4f46e5",
    maskColor: "rgba(250, 250, 250, 0.85)",
    chart: {
      tick: "#71717a",
      tooltipBg: "#ffffff",
      tooltipBorder: "#e4e4e7",
      tooltipText: "#09090b",
      line: "#4f46e5",
    },
  },
  dark: {
    edgeStroke: "#6366f1",
    gridColor: "#27272a",
    nodeColor: "#6366f1",
    maskColor: "rgba(9, 9, 11, 0.8)",
    chart: {
      tick: "#71717a",
      tooltipBg: "#0c0c0f",
      tooltipBorder: "#27272a",
      tooltipText: "#fafafa",
      line: "#6366f1",
    },
  },
} as const;

export function useFlowTheme() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const palette = !mounted || resolvedTheme === "dark" ? themes.dark : themes.light;

  return { mounted, isDark: palette === themes.dark, ...palette };
}
