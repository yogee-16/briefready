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

  // Live 0ms Stage 0 preview while typing so users immediately feel the Spec Linter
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

  // Smooth-scroll the matching span into view when user clicks an audit card on the right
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
      className="flex flex-col rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden"
    >
      {/* Pane Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-500" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-700">
            Original Client Request (Verbatim)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {showAnnotatedView ? (
            <>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  Confirmed
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 border border-amber-200 border-dashed">
                  <AlertTriangle className="h-3 w-3" />
                  Unclear
                </span>
                {result && result.outOfScope.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 border border-slate-300">
                    <Ban className="h-3 w-3" />
                    Out of Scope
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onToggleEditMode(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Text
              </button>
            </>
          ) : (
            result && (
              <button
                type="button"
                onClick={() => onToggleEditMode(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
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
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 min-h-[250px] max-h-[420px] overflow-y-auto text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words font-normal">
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
                    ? "bg-emerald-100/85 text-emerald-950 border-b-2 border-emerald-500 hover:bg-emerald-200/85"
                    : span.kind === "confirmed_out_of_scope"
                    ? "bg-slate-200/85 text-slate-800 border-b-2 border-slate-500 line-through decoration-slate-500/75 hover:bg-slate-300/80"
                    : "bg-amber-100/90 text-amber-950 border-b-2 border-dashed border-amber-500 hover:bg-amber-200/90";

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
                        "ring-2 ring-indigo-500 ring-offset-1 highlight-active-ring",
                      isDimmed && "opacity-45 hover:opacity-90"
                    )}
                  >
                    {seg.text}
                  </span>
                );
              })}
            </div>

            {/* Active Citation Offset Bar (Code-Linter Traceability!) */}
            {activeSpan ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/75 px-3 py-2 text-xs text-indigo-950 animate-fade-up">
                <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="rounded bg-indigo-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    chars {activeSpan.start}–{activeSpan.end}
                  </span>
                  <span className="font-semibold truncate">
                    {activeSpan.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClearActiveClaim}
                  aria-label="Clear highlight focus"
                  className="rounded p-0.5 text-indigo-600 hover:bg-indigo-100 cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click any highlighted phrase to spotlight its exact character
                offset and audit card, or click{" "}
                <span className="font-semibold text-slate-700">Edit Text</span>{" "}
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
                "w-full flex-1 min-h-[240px] resize-y rounded-xl border bg-white p-4 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition",
                inputError || isOverLimit
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
              )}
            />

            {/* Validation / Inline Error Message */}
            {(inputError || isOverLimit || isTooShort) && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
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
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span
                  className={cn(
                    "font-mono tabular-nums",
                    isOverLimit
                      ? "font-semibold text-rose-600"
                      : charCount > MAX_INPUT_CHARS * 0.85
                      ? "text-amber-600 font-medium"
                      : "text-slate-500"
                  )}
                >
                  {charCount.toLocaleString()} /{" "}
                  {MAX_INPUT_CHARS.toLocaleString()} chars
                </span>
                <span className="hidden sm:inline text-slate-400">·</span>
                <span className="hidden sm:inline text-slate-400">
                  ⌘/Ctrl + Enter to audit
                </span>
              </div>

              <button
                type="button"
                onClick={onAnalyze}
                disabled={!canSubmit}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition",
                  canSubmit
                    ? "bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.99] cursor-pointer"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                )}
              >
                <Sparkles className="h-4 w-4" />
                {isLoading
                  ? "Auditing & Verifying..."
                  : result
                  ? "Re-Analyze Brief"
                  : "Audit Client Request"}
              </button>
            </div>
          </div>
        )}

        {/* Stage 0 Deterministic Pre-Scanner Strip */}
        <div className="rounded-xl border border-amber-200/90 bg-amber-50/70 p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              <Zap className="h-3.5 w-3.5 text-amber-600" />
              Stage 0 Pre-Scanner —{" "}
              {liveStage0
                ? `${liveStage0.vagueTerms.length} Vague ${
                    liveStage0.vagueTerms.length === 1 ? "Term" : "Terms"
                  } Flagged`
                : "0ms Deterministic Lexicon Ready"}
            </div>
            {liveStage0 && (
              <span className="text-[11px] font-mono text-amber-700/80">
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
                        ? "border-indigo-500 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500"
                        : "border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                    )}
                  >
                    &ldquo;{hit.matchedText}&rdquo;
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-amber-900/75">
              {text.trim()
                ? "No subjective or hedged words from our 68-term lexicon detected yet."
                : 'Paste a message or load a sample to instantly flag vague triggers like "modern", "ASAP", "simple", or "if possible".'}
            </p>
          )}
        </div>

        {/* Upfront Privacy & Ephemeral Processing Notice */}
        <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500 mt-0.5" />
          <p>
            <span className="font-semibold text-slate-700">Privacy Notice:</span>{" "}
            Text is sent ephemerally to Google&apos;s Gemini API (
            <code className="font-mono text-[11px]">store: false</code>) and is
            not saved by BriefReady. Remove client phone numbers, NDA terms, or
            payment details before pasting.
          </p>
        </div>
      </div>
    </section>
  );
}
