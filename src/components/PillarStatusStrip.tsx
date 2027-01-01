"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type {
  EditableBriefField,
  PillarAudit,
  PillarKey,
} from "@/lib/types";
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
      className="rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-xs backdrop-blur-xs"
    >
      <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
          7-Pillar Kickoff Audit Radar
        </span>
        <span className="text-[11px] text-slate-400">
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
              ? "border-emerald-200 bg-emerald-50/75 text-emerald-900 hover:bg-emerald-100/80"
              : effectiveStatus === "unclear"
              ? "border-amber-200 bg-amber-50/80 text-amber-900 hover:bg-amber-100/80"
              : "border-rose-200/90 bg-rose-50/60 text-rose-900 hover:bg-rose-100/70";

          return (
            <button
              key={audit.pillar}
              type="button"
              onClick={() => onSelectPillar(audit.pillar)}
              title={`${idx + 1}. ${audit.label} — ${
                resolvedByEdit
                  ? "Resolved by freelancer"
                  : effectiveStatus === "confirmed"
                  ? "Verified from client quote"
                  : effectiveStatus === "unclear"
                  ? "Mentioned vaguely / needs confirmation"
                  : "Missing from client request"
              }`}
              className={cn(
                "flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left transition cursor-pointer",
                tone,
                isSelected && "ring-2 ring-indigo-500 ring-offset-1"
              )}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-mono opacity-65">
                  0{idx + 1}
                </div>
                <div className="text-[11px] font-bold truncate leading-tight">
                  {RADAR_SHORT_LABELS[audit.pillar]}
                </div>
              </div>
              {effectiveStatus === "confirmed" ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : effectiveStatus === "unclear" ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              ) : (
                <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
