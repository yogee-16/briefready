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
      ? "#10B981"
      : clamped >= 40
      ? "#F59E0B"
      : "#EF4444";

  const textColor =
    clamped >= 70
      ? "text-[#065F46]"
      : clamped >= 40
      ? "text-[#92400E]"
      : "text-[#991B1B]";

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
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500 ease-out"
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
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#475569]">
          Brief Readiness
        </div>
        <div className="text-xs font-extrabold text-[#0F172A] tabular-nums">
          {confirmedCount}/7{" "}
          <span className="font-medium text-[#475569]">pillars locked</span>
        </div>
      </div>
    </div>
  );
}
