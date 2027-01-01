"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Edit3,
  Eye,
  Lock,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { runStage0PreScanner } from "@/lib/pre-scanner";
import {
  MAX_INPUT_CHARS,
  MIN_INPUT_CHARS,
  type AnalysisResult,
  type HighlightSpan,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface OriginalRequestPaneProps {
  text: string;
  onChangeText: (value: string) => void;
  result: AnalysisResult | null;
  isEditingInput: boolean;
  onToggleEditMode: (editing: boolean) => void;
  isLoading: boolean;
  inputError: string | null;
  onAnalyze: () => void;
  activeClaimId: string | null;
  onClearActiveClaim: () => void;
  onSelectSpan: (span: HighlightSpan) => void;
  onSelectVagueTerm: (vagueId: string) => void;
}

interface TextSegment {
  type: "plain" | "span";
  text: string;
  span?: HighlightSpan;
  key: string;
}

function buildRenderedSegments(
  rawText: string,
  highlights: HighlightSpan[]
): TextSegment[] {
  if (highlights.length === 0) {
    return [{ type: "plain", text: rawText, key: "plain-0" }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const span of highlights) {
    if (span.start > cursor) {
      segments.push({
        type: "plain",
        text: rawText.slice(cursor, span.start),
        key: `plain-${cursor}`,
      });
    }
    const safeStart = Math.max(cursor, span.start);
    if (span.end > safeStart) {
      segments.push({
        type: "span",
        text: rawText.slice(safeStart, span.end),
        span,
        key: span.id,
      });
      cursor = span.end;
    }
  }

  if (cursor < rawText.length) {
    segments.push({
      type: "plain",
      text: rawText.slice(cursor),
      key: `plain-${cursor}`,
    });
  }

  return segments;
}

export function OriginalRequestPane({
  text,
  onChangeText,
  result,
  isEditingInput,
  onToggleEditMode,
  isLoading,
  inputError,
  onAnalyze,
  activeClaimId,
  onClearActiveClaim,
  onSelectSpan,
  onSelectVagueTerm,
}: OriginalRequestPaneProps) {
  const spanRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const liveStage0 = useMemo(() => {
    if (result && !isEditingInput) return result.stage0;
    if (!text.trim()) return null;
    return runStage0PreScanner(text);
  }, [text, result, isEditingInput]);

  const showAnnotatedView = Boolean(result) && !isEditingInput;
  const charCount = text.length;
  const isOverLimit = charCount > MAX_INPUT_CHARS;
  const isTooShort =
    text.trim().length > 0 && text.trim().length < MIN_INPUT_CHARS;
  const canSubmit =
    !isLoading && text.trim().length >= MIN_INPUT_CHARS && !isOverLimit;

  const segments = useMemo(() => {
    if (!result || !showAnnotatedView) return [];
    return buildRenderedSegments(result.rawText, result.highlights);
  }, [result, showAnnotatedView]);

  const activeSpan = useMemo(() => {
    if (!activeClaimId || !result) return null;
    return (
      result.highlights.find((h) => h.claimIds.includes(activeClaimId)) ?? null
    );
  }, [activeClaimId, result]);

  useEffect(() => {
    if (!activeSpan || !showAnnotatedView) return;
    const el = spanRefs.current[activeSpan.id];
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeSpan, showAnnotatedView]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSubmit) {
      e.preventDefault();
      onAnalyze();
    }
  };

  return (
    <section
      aria-label="Original Client Request"
      className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-xs overflow-hidden"
    >
      {/* Pane Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#4F46E5]" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#0F172A]">
            Original Client Request (Verbatim)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {showAnnotatedView ? (
            <>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[#065F46] border border-[#10B981]/50">
                  <CheckCircle2 className="h-3 w-3 text-[#10B981]" />
                  Confirmed
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[#92400E] border border-[#F59E0B]/60 border-dashed">
                  <AlertTriangle className="h-3 w-3 text-[#F59E0B]" />
                  Unclear
                </span>
                {result && result.outOfScope.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-2 py-0.5 text-[#475569] border border-[#CBD5E1]">
                    <Ban className="h-3 w-3 text-[#475569]" />
                    Out of Scope
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onToggleEditMode(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] transition cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#475569]" />
                Edit Text
              </button>
            </>
          ) : (
            result && (
              <button
                type="button"
                onClick={() => onToggleEditMode(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#4F46E5]/30 bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#4F46E5] hover:bg-[#E0E7FF] transition cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                View Highlights
              </button>
            )
          )}
        </div>
      </div>

      {/* Main Content Area: Annotated Viewer OR Raw Textarea */}
      <div className="flex-1 p-4 flex flex-col gap-3">
        {showAnnotatedView && result ? (
          <div className="flex-1 flex flex-col gap-2.5">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 min-h-[250px] max-h-[420px] overflow-y-auto text-[15px] leading-relaxed text-[#0F172A] whitespace-pre-wrap break-words font-normal">
              {segments.map((seg) => {
                if (seg.type === "plain" || !seg.span) {
                  return (
                    <React.Fragment key={seg.key}>{seg.text}</React.Fragment>
                  );
                }

                const span = seg.span;
                const isActive =
                  activeClaimId !== null &&
                  span.claimIds.includes(activeClaimId);
                const isDimmed = activeClaimId !== null && !isActive;

                const styleClass =
                  span.kind === "confirmed"
                    ? "bg-[#ECFDF5] text-[#065F46] border-b-2 border-[#10B981] hover:bg-[#D1FAE5]"
                    : span.kind === "confirmed_out_of_scope"
                    ? "bg-[#F1F5F9] text-[#475569] border-b-2 border-[#94A3B8] line-through decoration-[#64748B] hover:bg-[#E2E8F0]"
                    : "bg-[#FFFBEB] text-[#92400E] border-b-2 border-dashed border-[#F59E0B] hover:bg-[#FEF3C7]";

                return (
                  <span
                    key={seg.key}
                    ref={(el) => {
                      spanRefs.current[span.id] = el;
                    }}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectSpan(span)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectSpan(span);
                      }
                    }}
                    title={`${span.label} [chars ${span.start}–${span.end}] — click to inspect`}
                    className={cn(
                      "rounded px-1 py-0.5 font-medium transition-all cursor-pointer box-decoration-clone",
                      styleClass,
                      isActive &&
                        "ring-2 ring-[#4F46E5] ring-offset-1 highlight-active-ring",
                      isDimmed && "opacity-45 hover:opacity-90"
                    )}
                  >
                    {seg.text}
                  </span>
                );
              })}
            </div>

            {/* Active Citation Offset Bar */}
            {activeSpan ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#4F46E5]/30 bg-[#EEF2FF] px-3 py-2 text-xs text-[#0F172A] animate-fade-up">
                <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="rounded bg-[#4F46E5] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFFFFF]">
                    chars {activeSpan.start}–{activeSpan.end}
                  </span>
                  <span className="font-semibold truncate text-[#0F172A]">
                    {activeSpan.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClearActiveClaim}
                  aria-label="Clear highlight focus"
                  className="rounded p-0.5 text-[#4F46E5] hover:bg-[#E0E7FF] cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#475569]">
                Click any highlighted phrase to spotlight its exact character
                offset and audit card, or click{" "}
                <span className="font-semibold text-[#0F172A]">Edit Text</span>{" "}
                to modify and re-audit.
              </p>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-2.5">
            <label htmlFor="client-request-input" className="sr-only">
              Paste raw client project message
            </label>
            <textarea
              id="client-request-input"
              value={text}
              onChange={(e) => onChangeText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Paste a raw WhatsApp chat, DM, or client email here...\n\nExample: "Hi! Need a modern website for my bakery ASAP. Keep it simple with a menu page and a WhatsApp order button. Budget is around 25k, want to launch before Jan 20 if possible."`}
              rows={10}
              aria-invalid={Boolean(inputError || isOverLimit)}
              aria-describedby="input-helper-bar"
              className={cn(
                "w-full flex-1 min-h-[240px] resize-y rounded-xl border bg-[#FFFFFF] p-4 text-[15px] leading-relaxed text-[#0F172A] placeholder:text-[#475569]/65 focus:outline-none focus:ring-2 transition",
                inputError || isOverLimit
                  ? "border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/20"
                  : "border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-[#4F46E5]/15"
              )}
            />

            {/* Validation / Inline Error Message (#EF4444 on #FEF2F2) */}
            {(inputError || isOverLimit || isTooShort) && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#EF4444]/50 bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444] mt-0.5" />
                <span>
                  {inputError ||
                    (isOverLimit
                      ? `Message is ${(charCount - MAX_INPUT_CHARS).toLocaleString()} characters over the ${MAX_INPUT_CHARS.toLocaleString()}-character limit. Trim email signatures or quoted history.`
                      : "Enter at least 3 characters from a client request to audit.")}
                </span>
              </div>
            )}

            {/* Helper & Action Bar */}
            <div
              id="input-helper-bar"
              className="flex flex-wrap items-center justify-between gap-2 pt-0.5"
            >
              <div className="flex items-center gap-3 text-xs text-[#475569]">
                <span
                  className={cn(
                    "font-mono tabular-nums",
                    isOverLimit
                      ? "font-semibold text-[#EF4444]"
                      : charCount > MAX_INPUT_CHARS * 0.85
                      ? "text-[#F59E0B] font-medium"
                      : "text-[#475569]"
                  )}
                >
                  {charCount.toLocaleString()} /{" "}
                  {MAX_INPUT_CHARS.toLocaleString()} chars
                </span>
                <span className="hidden sm:inline text-[#CBD5E1]">·</span>
                <span className="hidden sm:inline text-[#475569]">
                  ⌘/Ctrl + Enter to analyze
                </span>
              </div>

              <button
                type="button"
                onClick={onAnalyze}
                disabled={!canSubmit}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs transition",
                  canSubmit
                    ? "bg-[#4F46E5] text-[#FFFFFF] hover:bg-[#4338CA] active:scale-[0.99] cursor-pointer"
                    : "bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed"
                )}
              >
                <Sparkles className="h-4 w-4" />
                {isLoading
                  ? "Auditing & Verifying..."
                  : result
                  ? "Re-Analyze Brief"
                  : "Analyze Prompt"}
              </button>
            </div>
          </div>
        )}

        {/* Stage 0 Deterministic Pre-Scanner Strip (#F59E0B on #FFFBEB) */}
        <div className="rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#92400E]">
              <Zap className="h-3.5 w-3.5 text-[#F59E0B]" />
              Stage 0 Pre-Scanner —{" "}
              {liveStage0
                ? `${liveStage0.vagueTerms.length} Vague ${
                    liveStage0.vagueTerms.length === 1 ? "Term" : "Terms"
                  } Flagged`
                : "0ms Deterministic Lexicon Ready"}
            </div>
            {liveStage0 && (
              <span className="text-[11px] font-mono text-[#92400E]">
                {liveStage0.durationMs.toFixed(1)} ms
              </span>
            )}
          </div>

          {liveStage0 && liveStage0.vagueTerms.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {liveStage0.vagueTerms.map((hit) => {
                const isSelected = activeClaimId === hit.id;
                return (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => onSelectVagueTerm(hit.id)}
                    title={`${hit.reason} [chars ${hit.start}–${hit.end}]`}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold transition cursor-pointer",
                      isSelected
                        ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] ring-1 ring-[#4F46E5]"
                        : "border-[#F59E0B]/50 bg-[#FFFFFF] text-[#92400E] hover:border-[#F59E0B]"
                    )}
                  >
                    &ldquo;{hit.matchedText}&rdquo;
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#92400E]/85">
              {text.trim()
                ? "No subjective or hedged words from our 68-term lexicon detected yet."
                : 'Paste a message or load a sample to instantly flag vague triggers like "modern", "ASAP", "simple", or "if possible".'}
            </p>
          )}
        </div>

        {/* Upfront Privacy & Ephemeral Processing Notice */}
        <div className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs text-[#475569]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#475569] mt-0.5" />
          <p>
            <span className="font-semibold text-[#0F172A]">Privacy Notice:</span>{" "}
            Text is sent to Google&apos;s Gemini API (interactions{" "}
            <code className="font-mono text-[11px]">store: false</code>; Google
            Free-Tier data-use terms apply — do not paste confidential info,
            NDAs, phone numbers, or payment details). BriefReady stores nothing
            on any server; an in-tab draft clears when you close the tab or
            click Clear.
          </p>
        </div>
      </div>
    </section>
  );
}
