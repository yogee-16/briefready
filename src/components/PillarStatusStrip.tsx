"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { EditableBriefField, PillarAudit, PillarKey } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PillarStatusStripProps {
  pillars: PillarAudit[];
  briefFields: EditableBriefField[];
  selectedPillar: PillarKey | null;
  onSelectPillar: (pillar: PillarKey) => void;
}

const RADAR_SHORT_LABELS: Record<PillarKey, string> = {
  deliverables: "Deliverables",
  features: "Features",
  content_assets: "Assets",
  timeline: "Timeline",
  budget_constraints: "Budget",
  roles_ownership: "Roles",
  definition_of_done: "Sign-Off",
};

export function PillarStatusStrip({
  pillars,
  briefFields,
  selectedPillar,
  onSelectPillar,
}: PillarStatusStripProps) {
  return (
    <div
      aria-label="7 Canonical Kickoff Pillars Status"
      className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#475569]">
          7-Pillar Kickoff Audit Radar
        </span>
        <span className="text-[11px] text-[#475569]">
          Click any pillar to inspect or resolve
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-1.5">
        {pillars.map((audit, idx) => {
          const briefField = briefFields.find((f) => f.pillar === audit.pillar);
          const resolvedByEdit =
            briefField?.status === "confirmed" && audit.status !== "confirmed";
          const effectiveStatus = resolvedByEdit ? "confirmed" : audit.status;
          const isSelected = selectedPillar === audit.pillar;

          const tone =
            effectiveStatus === "confirmed"
              ? "border-[#10B981]/50 bg-[#ECFDF5] text-[#065F46] hover:border-[#10B981]"
              : effectiveStatus === "unclear"
              ? "border-[#F59E0B]/55 bg-[#FFFBEB] text-[#92400E] hover:border-[#F59E0B]"
              : "border-[#EF4444]/45 bg-[#FEF2F2] text-[#991B1B] hover:border-[#EF4444]";

          return (
            <button
              key={audit.pillar}
              type="button"
              onClick={() => onSelectPillar(audit.pillar)}
              title={`${idx + 1}. ${audit.label} — ${
                resolvedByEdit
                  ? "Resolved manually"
                  : effectiveStatus === "confirmed"
                  ? "Verified from client quote"
                  : effectiveStatus === "unclear"
                  ? "Needs clarification"
                  : "Missing from client request"
              }`}
              className={cn(
                "flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left transition cursor-pointer",
                tone,
                isSelected && "ring-2 ring-[#4F46E5] ring-offset-1"
              )}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-mono opacity-70">
                  0{idx + 1}
                </div>
                <div className="text-[11px] font-bold truncate leading-tight">
                  {RADAR_SHORT_LABELS[audit.pillar]}
                </div>
              </div>
              {effectiveStatus === "confirmed" ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
              ) : effectiveStatus === "unclear" ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
              ) : (
                <XCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
