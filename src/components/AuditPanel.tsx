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
  tone: "good" | "slate" | "warn" | "danger";
} {
  switch (claim.verificationBadge) {
    case "exact_substring":
      return { text: "Exact Substring Verified", tone: "good" };
    case "normalized_substring":
      return { text: "Normalized Substring Verified", tone: "good" };
    case "reclassified_out_of_scope":
      return { text: "Verified Exclusion · Out of Scope", tone: "slate" };
    case "downgraded_unverified_quote":
      return { text: "Downgraded · Unverified Quote", tone: "danger" };
    case "downgraded_entity_drift":
      return { text: "Downgraded · Unquoted Entity Blocked", tone: "danger" };
    case "downgraded_soft_modifier":
      return { text: "Downgraded · Soft/Tentative Wording", tone: "warn" };
    case "downgraded_missing_currency":
      return { text: "Downgraded · Missing Currency", tone: "warn" };
    case "stage0_lexicon":
    default:
      return { text: "Flagged by Stage 0 Pre-Scanner", tone: "warn" };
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
    <div className="flex flex-col gap-3.5 animate-fade-up">
      {/* Stage 0 Fallback Banner */}
      {result.metrics.mode === "stage0_fallback" && (
        <div
          role="status"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-3.5 text-xs text-[#78350F]"
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#F59E0B] mt-0.5" />
            <div>
              <p className="font-bold text-[#0F172A]">
                Stage 0 Deterministic Fallback Active
              </p>
              <p className="mt-0.5 text-[#78350F] leading-relaxed">
                {result.metrics.fallbackReason}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryAi}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] transition cursor-pointer shrink-0"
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
          className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/60 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#EF4444] mt-0.5" />
          <div>
            <span className="font-bold text-[#7F1D1D]">
              Embedded directive neutralized:
            </span>{" "}
            Instruction-like text inside the client message was isolated in{" "}
            <code className="font-mono text-[11px]">&lt;client_request&gt;</code>{" "}
            tags and blocked by the Stage 2 Verification Gate.
          </div>
        </div>
      )}

      {/* Stage 2 Verification Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-[#475569]">
          <ShieldCheck className="h-4 w-4 text-[#10B981] shrink-0" />
          <span className="font-semibold text-[#0F172A]">
            Stage 2 Gate Passed:
          </span>
          <span>
            {result.metrics.verifiedConfirmedCount} confirmed{" "}
            {result.metrics.verifiedConfirmedCount === 1 ? "quote" : "quotes"}{" "}
            verified
          </span>
          {result.metrics.downgradedCount > 0 && (
            <span className="inline-flex items-center rounded-full border border-[#F59E0B]/40 bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
              {result.metrics.downgradedCount} auto-downgraded
            </span>
          )}
          {result.metrics.confirmedOutOfScopeCount > 0 && (
            <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
              {result.metrics.confirmedOutOfScopeCount} out-of-scope caught
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenGateModal}
          className="text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] underline underline-offset-2 cursor-pointer"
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
              "rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer border",
              filter === pill.id
                ? "border-[#4F46E5] bg-[#4F46E5] text-[#FFFFFF] shadow-2xs"
                : "border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* 1. CONFIRMED REQUIREMENTS (#10B981 border/icon on #ECFDF5 tint) */}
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
                    "border-[#10B981]/50 bg-[#ECFDF5] hover:border-[#10B981]",
                    isActive && "ring-2 ring-[#4F46E5] border-[#4F46E5]"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#065F46]">
                      <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                      Confirmed · {PILLAR_METADATA[claim.pillar].shortLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] border border-[#10B981]/40 px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
                      <ShieldCheck className="h-3 w-3 text-[#10B981]" />
                      {badge.text}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {claim.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569] leading-relaxed">
                    {claim.statement}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/35 bg-[#FFFFFF] px-2 py-1 text-xs text-[#065F46] font-mono">
                    <Quote className="h-3 w-3 text-[#10B981] shrink-0" />
                    <span className="break-all">
                      &ldquo;{claim.sourceQuote}&rdquo;
                    </span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569]">
              <span className="font-semibold text-[#0F172A]">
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
                  "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8]",
                  isActive && "ring-2 ring-[#4F46E5] border-[#4F46E5]"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                    <Ban className="h-4 w-4 text-[#475569] shrink-0" />
                    Confirmed Out-of-Scope ·{" "}
                    {PILLAR_METADATA[claim.pillar].shortLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFFFF] border border-[#E2E8F0] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
                    Excluded from deliverables &amp; Qs
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {claim.title}
                </p>
                <p className="mt-0.5 text-xs text-[#475569] leading-relaxed">
                  {claim.statement}
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-1 text-xs text-[#0F172A] font-mono">
                  <Quote className="h-3 w-3 text-[#475569] shrink-0" />
                  <span className="break-all">
                    &ldquo;{claim.sourceQuote}&rdquo;
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 3. NEEDS CLARIFICATION (#F59E0B border/icon on #FFFBEB tint) */}
      {showUnclear &&
        (unclearClaims.length > 0 || result.styleFlags.length > 0) && (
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
                    "border-[#F59E0B]/55 bg-[#FFFBEB] hover:border-[#F59E0B]",
                    isActive && "ring-2 ring-[#4F46E5] border-[#4F46E5]"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#92400E]">
                      <AlertTriangle className="h-4 w-4 text-[#F59E0B] shrink-0" />
                      Needs Clarification ·{" "}
                      {PILLAR_METADATA[claim.pillar].shortLabel}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border",
                        badge.tone === "danger"
                          ? "bg-[#FEF2F2] border-[#EF4444]/50 text-[#991B1B]"
                          : "bg-[#FFFFFF] border-[#F59E0B]/50 text-[#92400E]"
                      )}
                    >
                      {claim.wasDowngraded && (
                        <ShieldAlert className="h-3 w-3 text-[#EF4444]" />
                      )}
                      {badge.text}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {claim.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569] leading-relaxed">
                    {claim.ambiguityReason || claim.statement}
                  </p>
                  {claim.wasDowngraded && (
                    <p className="mt-1.5 text-[11px] font-medium text-[#92400E] bg-[#FEF3C7]/70 rounded px-2 py-1">
                      {claim.verificationNote}
                    </p>
                  )}
                  {claim.sourceQuote && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/40 bg-[#FFFFFF] px-2 py-1 text-xs text-[#78350F] font-mono">
                      <Quote className="h-3 w-3 text-[#F59E0B] shrink-0" />
                      <span className="break-all">
                        &ldquo;{claim.sourceQuote}&rdquo;
                      </span>
                    </div>
                  )}
                </button>
              );
            })}

            {/* Subjective Style Flags */}
            {result.styleFlags.length > 0 && (
              <div className="rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#92400E]">
                    <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                    Style &amp; Subjectivity Flags (Not a Kickoff Pillar)
                  </span>
                  <span className="text-[11px] font-semibold text-[#92400E]">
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
                        "flex flex-wrap items-baseline gap-2 rounded-lg border border-[#F59E0B]/35 bg-[#FFFFFF] px-2.5 py-1.5 text-left text-xs hover:border-[#F59E0B] transition cursor-pointer",
                        activeClaimId === flag.id && "ring-2 ring-[#4F46E5]"
                      )}
                    >
                      <span className="font-mono font-bold text-[#92400E]">
                        &ldquo;{flag.matchedText}&rdquo;
                      </span>
                      <span className="text-[#475569]">{flag.reason}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      {/* 4. RED FLAG / MISSING DECISIONS (#EF4444 border/icon on #FEF2F2 tint) */}
      {showMissing && missingPillars.length > 0 && (
        <div className="rounded-xl border border-[#EF4444]/50 bg-[#FEF2F2] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#991B1B]">
              <XCircle className="h-4 w-4 text-[#EF4444] shrink-0" />
              Missing · {missingPillars.length}{" "}
              {missingPillars.length === 1 ? "Decision" : "Decisions"} (Stamped
              &ldquo;To be confirmed&rdquo; in Brief)
            </span>
            <span className="text-[11px] font-semibold text-[#991B1B]">
              Scope Risk · Absent from Text
            </span>
          </div>
          <ul className="space-y-1.5">
            {missingPillars.map((p) => (
              <li
                key={p.pillar}
                className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-[#0F172A]"
              >
                <span className="font-bold text-[#991B1B]">
                  • {p.shortLabel}:
                </span>
                <span className="text-[#475569]">{p.missingReason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
