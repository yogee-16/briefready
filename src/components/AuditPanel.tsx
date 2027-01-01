"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Quote,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  PILLAR_METADATA,
  type AnalysisResult,
  type VerifiedClaim,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface AuditPanelProps {
  result: AnalysisResult;
  activeClaimId: string | null;
  onSelectClaim: (claimId: string) => void;
  onRetryAi: () => void;
  onOpenGateModal: () => void;
}

type AuditFilter = "all" | "confirmed" | "out_of_scope" | "unclear" | "missing";

function badgeLabel(claim: VerifiedClaim): {
  text: string;
  tone: "emerald" | "slate" | "amber" | "rose";
} {
  switch (claim.verificationBadge) {
    case "exact_substring":
      return { text: "Exact Substring Verified", tone: "emerald" };
    case "normalized_substring":
      return { text: "Normalized Substring Verified", tone: "emerald" };
    case "reclassified_out_of_scope":
      return { text: "Verified Exclusion · Out of Scope", tone: "slate" };
    case "downgraded_unverified_quote":
      return { text: "Downgraded · Unverified Quote", tone: "rose" };
    case "downgraded_entity_drift":
      return { text: "Downgraded · Unquoted Entity Blocked", tone: "rose" };
    case "downgraded_soft_modifier":
      return { text: "Downgraded · Soft/Tentative Wording", tone: "amber" };
    case "downgraded_missing_currency":
      return { text: "Downgraded · Missing Currency", tone: "amber" };
    case "stage0_lexicon":
    default:
      return { text: "Flagged by Stage 0 Pre-Scanner", tone: "amber" };
  }
}

export function AuditPanel({
  result,
  activeClaimId,
  onSelectClaim,
  onRetryAi,
  onOpenGateModal,
}: AuditPanelProps) {
  const [filter, setFilter] = useState<AuditFilter>("all");

  const confirmedClaims = useMemo(
    () => result.claims.filter((c) => c.status === "confirmed"),
    [result.claims]
  );
  const unclearClaims = useMemo(
    () => result.claims.filter((c) => c.status === "unclear"),
    [result.claims]
  );
  const missingPillars = useMemo(
    () => result.pillars.filter((p) => p.status === "missing"),
    [result.pillars]
  );

  const showConfirmed = filter === "all" || filter === "confirmed";
  const showOutOfScope = filter === "all" || filter === "out_of_scope";
  const showUnclear = filter === "all" || filter === "unclear";
  const showMissing = filter === "all" || filter === "missing";

  return (
    <div className="flex flex-col gap-3.5">
      {/* Stage 0 Fallback Banner (Zero-Crash Transparency) */}
      {result.metrics.mode === "stage0_fallback" && (
        <div
          role="status"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-bold text-amber-950">
                Stage 0 Deterministic Fallback Active
              </p>
              <p className="mt-0.5 text-amber-900/90 leading-relaxed">
                {result.metrics.fallbackReason}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryAi}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry AI
          </button>
        </div>
      )}

      {/* Prompt-Injection Isolation Alert */}
      {result.metrics.promptInjectionDetected && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <span className="font-bold">
              Prompt-injection directive neutralized:
            </span>{" "}
            Instruction-like text inside the client message was isolated in{" "}
            <code className="font-mono text-[11px]">&lt;client_request&gt;</code>{" "}
            tags and blocked by the Stage 2 Verification Gate.
          </div>
        </div>
      )}

      {/* Stage 2 Verification Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-700">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="font-semibold text-slate-900">
            Stage 2 Gate Passed:
          </span>
          <span>
            {result.metrics.verifiedConfirmedCount} confirmed{" "}
            {result.metrics.verifiedConfirmedCount === 1 ? "quote" : "quotes"}{" "}
            verified
          </span>
          {result.metrics.downgradedCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
              {result.metrics.downgradedCount} auto-downgraded
            </span>
          )}
          {result.metrics.confirmedOutOfScopeCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
              {result.metrics.confirmedOutOfScopeCount} out-of-scope caught
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenGateModal}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline underline-offset-2 cursor-pointer"
        >
          Inspect Gate ({result.metrics.pipelineLatencyMs} ms)
        </button>
      </div>

      {/* Filter Pills */}
      <div
        role="group"
        aria-label="Filter audit findings"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(
          [
            { id: "all", label: "All Findings" },
            {
              id: "confirmed",
              label: `Confirmed (${confirmedClaims.length})`,
            },
            ...(result.outOfScope.length > 0
              ? [
                  {
                    id: "out_of_scope" as const,
                    label: `Out of Scope (${result.outOfScope.length})`,
                  },
                ]
              : []),
            {
              id: "unclear",
              label: `Unclear (${unclearClaims.length + result.styleFlags.length})`,
            },
            {
              id: "missing",
              label: `Missing Pillars (${missingPillars.length})`,
            },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer border",
              filter === pill.id
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* 1. CONFIRMED REQUIREMENTS */}
      {showConfirmed && (
        <div className="flex flex-col gap-2">
          {confirmedClaims.length > 0 ? (
            confirmedClaims.map((claim) => {
              const isActive = activeClaimId === claim.id;
              const badge = badgeLabel(claim);
              return (
                <button
                  key={claim.id}
                  type="button"
                  onClick={() => onSelectClaim(claim.id)}
                  className={cn(
                    "w-full text-left rounded-xl border p-3.5 transition cursor-pointer",
                    "border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50",
                    isActive && "ring-2 ring-indigo-500 border-indigo-400"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      Confirmed · {PILLAR_METADATA[claim.pillar].shortLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3 w-3" />
                      {badge.text}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {claim.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-700 leading-relaxed">
                    {claim.statement}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-200/90 bg-white px-2 py-1 text-xs text-emerald-900 font-mono">
                    <Quote className="h-3 w-3 text-emerald-600 shrink-0" />
                    <span className="break-all">&ldquo;{claim.sourceQuote}&rdquo;</span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                0 Confirmed Requirements:
              </span>{" "}
              No concrete, unambiguous scope claims could be verified from this
              message. Unresolved pillars stay strictly stamped{" "}
              <span className="tbc-chip">To be confirmed</span>.
            </div>
          )}
        </div>
      )}

      {/* 2. CONFIRMED OUT-OF-SCOPE (NEGATIONS) */}
      {showOutOfScope && result.outOfScope.length > 0 && (
        <div className="flex flex-col gap-2">
          {result.outOfScope.map((claim) => {
            const isActive = activeClaimId === claim.id;
            return (
              <button
                key={claim.id}
                type="button"
                onClick={() => onSelectClaim(claim.id)}
                className={cn(
                  "w-full text-left rounded-xl border p-3.5 transition cursor-pointer",
                  "border-slate-300 bg-slate-100/75 hover:bg-slate-100",
                  isActive && "ring-2 ring-indigo-500 border-indigo-400"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Ban className="h-4 w-4 text-slate-600 shrink-0" />
                    Confirmed Out-of-Scope ·{" "}
                    {PILLAR_METADATA[claim.pillar].shortLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Excluded from deliverables &amp; Qs
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {claim.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-700 leading-relaxed">
                  {claim.statement}
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 font-mono">
                  <Quote className="h-3 w-3 text-slate-500 shrink-0" />
                  <span className="break-all">&ldquo;{claim.sourceQuote}&rdquo;</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. UNCLEAR / VAGUE / AUTO-DOWNGRADED */}
      {showUnclear && (unclearClaims.length > 0 || result.styleFlags.length > 0) && (
        <div className="flex flex-col gap-2">
          {unclearClaims.map((claim) => {
            const isActive = activeClaimId === claim.id;
            const badge = badgeLabel(claim);
            return (
              <button
                key={claim.id}
                type="button"
                onClick={() => onSelectClaim(claim.id)}
                className={cn(
                  "w-full text-left rounded-xl border p-3.5 transition cursor-pointer",
                  "border-amber-200 bg-amber-50/70 hover:bg-amber-50",
                  isActive && "ring-2 ring-indigo-500 border-indigo-400"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    Unclear · {PILLAR_METADATA[claim.pillar].shortLabel}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border",
                      badge.tone === "rose"
                        ? "bg-rose-50 border-rose-200 text-rose-700"
                        : "bg-white/90 border-amber-300 text-amber-800"
                    )}
                  >
                    {claim.wasDowngraded && <ShieldAlert className="h-3 w-3" />}
                    {badge.text}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {claim.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-700 leading-relaxed">
                  {claim.ambiguityReason || claim.statement}
                </p>
                {claim.wasDowngraded && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-900 bg-amber-100/80 rounded px-2 py-1">
                    {claim.verificationNote}
                  </p>
                )}
                {claim.sourceQuote && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-amber-300/80 bg-white px-2 py-1 text-xs text-amber-950 font-mono">
                    <Quote className="h-3 w-3 text-amber-600 shrink-0" />
                    <span className="break-all">
                      &ldquo;{claim.sourceQuote}&rdquo;
                    </span>
                  </div>
                )}
              </button>
            );
          })}

          {/* Subjective Style Flags (explicitly noted as style flags, not pillars) */}
          {result.styleFlags.length > 0 && (
            <div className="rounded-xl border border-amber-200/90 bg-amber-50/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  Style &amp; Subjectivity Flags (Not a Kickoff Pillar)
                </span>
                <span className="text-[11px] font-semibold text-amber-800">
                  Flagged by Lexicon
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {result.styleFlags.map((flag) => (
                  <button
                    key={flag.id}
                    type="button"
                    onClick={() => onSelectClaim(flag.id)}
                    className={cn(
                      "flex flex-wrap items-baseline gap-2 rounded-lg border border-amber-200/80 bg-white px-2.5 py-1.5 text-left text-xs hover:bg-amber-50 transition cursor-pointer",
                      activeClaimId === flag.id && "ring-2 ring-indigo-500"
                    )}
                  >
                    <span className="font-mono font-bold text-amber-900">
                      &ldquo;{flag.matchedText}&rdquo;
                    </span>
                    <span className="text-slate-600">{flag.reason}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. MISSING DECISIONS (ABSENT FROM TEXT) */}
      {showMissing && missingPillars.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-900">
              <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
              Missing · {missingPillars.length}{" "}
              {missingPillars.length === 1 ? "Decision" : "Decisions"} (Stamped
              &ldquo;To be confirmed&rdquo; in Brief)
            </span>
            <span className="text-[11px] font-semibold text-rose-700">
              Absent from Text
            </span>
          </div>
          <ul className="space-y-1.5">
            {missingPillars.map((p) => (
              <li
                key={p.pillar}
                className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-rose-950"
              >
                <span className="font-bold text-rose-900">
                  • {p.shortLabel}:
                </span>
                <span className="text-rose-900/85">{p.missingReason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
