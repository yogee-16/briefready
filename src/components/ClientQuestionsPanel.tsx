"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  FileText,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import {
  formatQuestionsForEmail,
  formatQuestionsForMarkdown,
  formatQuestionsForWhatsApp,
} from "@/lib/formatters";
import {
  PILLAR_METADATA,
  type AnalysisResult,
  type ClientQuestionItem,
  type EditableBriefField,
  type QuestionPriority,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface ClientQuestionsPanelProps {
  result: AnalysisResult;
  briefFields: EditableBriefField[];
  questions: ClientQuestionItem[];
  onToggleQuestion: (id: string) => void;
  onEditQuestion: (id: string, text: string) => void;
  onDeleteQuestion: (id: string) => void;
  onAddQuestion: (priority: QuestionPriority, text: string) => void;
  onCopyFormatted: (key: string, text: string) => void;
  copiedKey: string | null;
}

type CopyFormat = "whatsapp" | "email" | "markdown";

const PRIORITY_STYLE: Record<
  QuestionPriority,
  { badge: string; label: string }
> = {
  P0: {
    badge: "bg-rose-100 text-rose-800 border-rose-200",
    label: "P0 · Blocker",
  },
  P1: {
    badge: "bg-amber-100 text-amber-900 border-amber-200",
    label: "P1 · Clarification",
  },
  P2: {
    badge: "bg-indigo-100 text-indigo-800 border-indigo-200",
    label: "P2 · Alignment",
  },
};

export function ClientQuestionsPanel({
  result,
  briefFields,
  questions,
  onToggleQuestion,
  onEditQuestion,
  onDeleteQuestion,
  onAddQuestion,
  onCopyFormatted,
  copiedKey,
}: ClientQuestionsPanelProps) {
  const [format, setFormat] = useState<CopyFormat>("whatsapp");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newPriority, setNewPriority] = useState<QuestionPriority>("P1");

  // Track pillars the freelancer manually resolved in Tab 2
  const manuallyResolvedPillars = useMemo(() => {
    const resolved = new Set<string>();
    for (const f of briefFields) {
      if (f.status === "confirmed" && f.defaultValue === "To be confirmed") {
        resolved.add(f.pillar);
      }
    }
    return resolved;
  }, [briefFields]);

  const confirmedSummaries = useMemo(
    () =>
      result.claims
        .filter((c) => c.status === "confirmed")
        .map((c) => `${c.title} ("${c.sourceQuote}")`),
    [result.claims]
  );

  const outOfScopeNotes = useMemo(
    () => result.outOfScope.map((c) => `${c.title} ("${c.sourceQuote}")`),
    [result.outOfScope]
  );

  const formattedPreview = useMemo(() => {
    if (format === "whatsapp") {
      return formatQuestionsForWhatsApp(result.projectTitle, questions);
    }
    if (format === "email") {
      return formatQuestionsForEmail(
        result.projectTitle,
        questions,
        confirmedSummaries,
        outOfScopeNotes
      );
    }
    return formatQuestionsForMarkdown(result.projectTitle, questions);
  }, [
    format,
    result.projectTitle,
    questions,
    confirmedSummaries,
    outOfScopeNotes,
  ]);

  const includedCount = questions.filter((q) => q.included).length;

  const commitEdit = (id: string) => {
    const trimmed = editDraft.trim();
    if (trimmed) {
      onEditQuestion(id, trimmed);
    }
    setEditingId(null);
    setEditDraft("");
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newQuestionText.trim();
    if (!trimmed) return;
    onAddQuestion(newPriority, trimmed);
    setNewQuestionText("");
  };

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      {/* 1. PRIORITIZED QUESTION EDITOR */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Prioritized Client Follow-Up Questions
            </h3>
            <p className="text-xs text-slate-500">
              {includedCount} of {questions.length} selected · Short,
              jargon-free questions ranked by scope risk (P0 → P2).
            </p>
          </div>
          {result.metrics.suppressedOutOfScopeQuestions > 0 && (
            <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              {result.metrics.suppressedOutOfScopeQuestions} excluded-topic Q
              suppressed
            </span>
          )}
        </div>

        <div className="p-4 space-y-2.5">
          {questions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-900">
              No unresolved kickoff questions! Add a custom question below if
              you want to double-check anything with the client.
            </div>
          ) : (
            <ul className="space-y-2">
              {questions.map((q) => {
                const style = PRIORITY_STYLE[q.priority];
                const isEditing = editingId === q.id;
                const isResolvedInBrief = manuallyResolvedPillars.has(q.pillar);

                return (
                  <li
                    key={q.id}
                    className={cn(
                      "rounded-xl border p-3 transition",
                      q.included
                        ? "border-slate-200 bg-white"
                        : "border-slate-200/70 bg-slate-50 opacity-65"
                    )}
                  >
                    {isEditing ? (
                      <div className="flex flex-col gap-2">
                        <textarea
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          rows={2}
                          autoFocus
                          className="w-full rounded-lg border border-indigo-300 bg-white p-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => commitEdit(q.id)}
                            className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft("");
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleQuestion(q.id)}
                          aria-label={
                            q.included
                              ? `Exclude question: ${q.question}`
                              : `Include question: ${q.question}`
                          }
                          className="mt-0.5 text-indigo-600 hover:text-indigo-800 cursor-pointer shrink-0"
                        >
                          {q.included ? (
                            <CheckSquare className="h-4 w-4" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-400" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                                style.badge
                              )}
                            >
                              {style.label}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              {PILLAR_METADATA[q.pillar].shortLabel}
                            </span>
                            {isResolvedInBrief && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Resolved in Brief
                              </span>
                            )}
                            {q.relatedQuote && (
                              <span className="text-[11px] font-mono text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                                &ldquo;{q.relatedQuote}&rdquo;
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                            {q.question}
                          </p>
                          {q.whyItMatters && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Why it matters: {q.whyItMatters}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(q.id);
                              setEditDraft(q.question);
                            }}
                            aria-label="Edit question"
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteQuestion(q.id)}
                            aria-label="Delete question"
                            className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {/* Add Custom Question */}
          <form onSubmit={handleAdd} className="flex flex-wrap gap-2 pt-1">
            <select
              value={newPriority}
              onChange={(e) =>
                setNewPriority(e.target.value as QuestionPriority)
              }
              aria-label="Question priority"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-400 focus:outline-none"
            >
              <option value="P0">P0</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
            </select>
            <input
              type="text"
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="Add a custom client question..."
              className="flex-1 min-w-[180px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={!newQuestionText.trim()}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                newQuestionText.trim()
                  ? "bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              )}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </div>
      </div>

      {/* 2. LIVE COPY-READY MESSAGE PREVIEW (WHATSAPP / EMAIL / MARKDOWN) */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
          <div className="flex items-center gap-1" role="tablist">
            {(
              [
                {
                  id: "whatsapp",
                  label: "WhatsApp",
                  icon: MessageSquare,
                },
                { id: "email", label: "Email", icon: Mail },
                { id: "markdown", label: "Markdown", icon: FileText },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={format === tab.id}
                  onClick={() => setFormat(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer",
                    format === tab.id
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onCopyFormatted(`preview_${format}`, formattedPreview)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition cursor-pointer"
          >
            {copiedKey === `preview_${format}` ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy{" "}
                {format === "whatsapp"
                  ? "WhatsApp"
                  : format === "email"
                  ? "Email"
                  : "Markdown"}
              </>
            )}
          </button>
        </div>

        <pre className="p-4 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap break-words font-sans bg-slate-50/40 max-h-[260px] overflow-y-auto">
          {formattedPreview}
        </pre>
      </div>
    </div>
  );
}
