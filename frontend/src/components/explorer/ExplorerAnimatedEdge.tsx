"use client";

import { memo } from "react";
import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

function AnimatedEdgeComponent(props: EdgeProps) {
  const {
    id, sourceX, sourceY, targetX, targetY,
    sourcePosition, targetPosition, style, markerEnd, label, data,
  } = props;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition,
  });

  const active = (data as { active?: boolean })?.active;
  const failed = (data as { failed?: boolean })?.failed;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          ...style,
          strokeWidth: active ? 3 : 2,
          stroke: failed ? "var(--color-danger)" : style?.stroke,
          opacity: failed ? 0.4 : 1,
        }}
        markerEnd={markerEnd}
      />
      {label && (
        <text x={labelX} y={labelY} className="fill-muted-foreground text-[10px] font-mono" textAnchor="middle" dominantBaseline="middle">
          {String(label)}
        </text>
      )}
      {active && (
        <>
          <circle r="5" fill="var(--color-accent)">
            <animateMotion dur="0.8s" repeatCount="1" path={edgePath} fill="freeze" />
          </circle>
          <circle r="4" fill="var(--color-accent)" opacity="0.6">
            <animateMotion dur="1.2s" repeatCount="indefinite" path={edgePath} />
          </circle>
        </>
      )}
    </>
  );
}

export const ExplorerAnimatedEdge = memo(AnimatedEdgeComponent);
