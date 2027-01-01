"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ReadinessRingProps {
  score: number;
  confirmedCount: number;
  size?: number;
}

export function ReadinessRing({
  score,
  confirmedCount,
  size = 44,
}: ReadinessRingProps) {
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 70
      ? "stroke-emerald-500"
      : clamped >= 40
      ? "stroke-amber-500"
      : "stroke-rose-500";

  const textColor =
    clamped >= 70
      ? "text-emerald-700"
      : clamped >= 40
      ? "text-amber-700"
      : "text-rose-700";

  return (
    <div
      className="flex items-center gap-2.5"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Brief Readiness Score ${clamped}% (${confirmedCount} of 7 pillars confirmed)`}
    >
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-slate-200"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={cn(strokeColor, "transition-all duration-500 ease-out")}
          />
        </svg>
        <span
          className={cn(
            "absolute text-[10px] font-extrabold tabular-nums tracking-tight",
            textColor
          )}
        >
          {clamped}%
        </span>
      </div>
      <div className="leading-tight">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Brief Readiness
        </div>
        <div className="text-xs font-extrabold text-slate-900 tabular-nums">
          {confirmedCount}/7{" "}
          <span className="font-medium text-slate-500">pillars locked</span>
        </div>
      </div>
    </div>
  );
}
