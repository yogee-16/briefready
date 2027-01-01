"use client";

import React from "react";
import type {
  AnalysisResult,
  ClientQuestionItem,
  DeliverableChecklistItem,
  EditableBriefField,
} from "@/lib/types";

interface PrintableBriefSheetProps {
  result: AnalysisResult;
  briefFields: EditableBriefField[];
  checklist: DeliverableChecklistItem[];
  questions: ClientQuestionItem[];
  liveReadinessScore: number;
  liveConfirmedCount: number;
}

/**
 * Executive, print-optimized 1-page Client Sign-Off Brief rendered cleanly
 * when the user clicks "Print / Save PDF". Hidden on screen, visible in print.
 */
export function PrintableBriefSheet({
  result,
  briefFields,
  checklist,
  questions,
  liveReadinessScore,
  liveConfirmedCount,
}: PrintableBriefSheetProps) {
  const activeQuestions = questions.filter((q) => q.included && q.question.trim());

  return (
    <div className="hidden print-only text-slate-900 bg-white">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3 mb-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-indigo-700">
            BriefReady · Evidence-Grounded Kickoff Brief
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950 mt-0.5">
            {result.projectTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Generated {new Date(result.analyzedAt).toLocaleDateString()} · Zero
            silent assumptions — unresolved items explicitly marked To be
            confirmed.
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Brief Readiness
          </div>
          <div className="text-2xl font-extrabold text-slate-950">
            {liveReadinessScore}%
          </div>
          <div className="text-xs text-slate-600">
            {liveConfirmedCount} / 7 pillars confirmed
          </div>
        </div>
      </div>

      {/* Original Client Request */}
      <div className="mb-4 rounded-lg border border-slate-300 bg-slate-50 p-3">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
          Original Client Message (Verbatim Reference)
        </div>
        <p className="text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
          {result.rawText}
        </p>
      </div>

      {/* 7-Pillar Grounded Brief */}
      <div className="mb-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
          1. Grounded Project Brief (7 Kickoff Pillars)
        </h2>
        <table className="w-full border-collapse text-xs">
          <tbody>
            {briefFields.map((field) => (
              <tr key={field.id} className="border-b border-slate-200">
                <td className="py-1.5 pr-3 font-bold text-slate-800 align-top w-1/3">
                  {field.label}
                </td>
                <td className="py-1.5 text-slate-800 align-top">
                  {field.status === "confirmed" ? (
                    <div>
                      <span>{field.value}</span>
                      {field.supportingQuotes.length > 0 && (
                        <div className="text-[10px] font-mono text-emerald-800 mt-0.5">
                          Verified quotes:{" "}
                          {field.supportingQuotes
                            .map((q) => `"${q}"`)
                            .join(", ")}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <span className="inline-block rounded border border-dashed border-rose-400 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                        To be confirmed
                      </span>
                      {field.caveat && (
                        <span className="ml-2 text-[11px] text-slate-500">
                          ({field.caveat})
                        </span>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Deliverables Checklist & Out-of-Scope */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="rounded-lg border border-slate-200 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            2. Deliverables Checklist (Confirmed Only)
          </h2>
          {checklist.length > 0 ? (
            <ul className="space-y-1 text-xs">
              {checklist.map((item) => (
                <li key={item.id} className="flex items-start gap-1.5">
                  <span className="font-mono">{item.checked ? "[x]" : "[ ]"}</span>
                  <span>
                    {item.text}
                    {item.sourceQuote && (
                      <span className="text-[10px] font-mono text-slate-500">
                        {" "}
                        (&ldquo;{item.sourceQuote}&rdquo;)
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              To be confirmed — no deliverables locked yet.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
            3. Confirmed Out-of-Scope Guardrails
          </h2>
          {result.outOfScope.length > 0 ? (
            <ul className="space-y-1 text-xs">
              {result.outOfScope.map((item) => (
                <li key={item.id}>
                  <strong>Excluded:</strong> {item.title}{" "}
                  <span className="text-[10px] font-mono text-slate-500">
                    (&ldquo;{item.sourceQuote}&rdquo;)
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">
              No explicit exclusions stated in the original message.
            </p>
          )}
        </div>
      </div>

      {/* Prioritized Questions */}
      {activeQuestions.length > 0 && (
        <div className="mb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
            4. Open Questions Before Quoting / Kickoff
          </h2>
          <ol className="list-decimal list-inside space-y-1 text-xs text-slate-800">
            {activeQuestions.map((q) => (
              <li key={q.id}>
                <strong className="font-mono">[{q.priority}]</strong> {q.question}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Sign-off Footer */}
      <div className="grid grid-cols-2 gap-8 border-t border-slate-300 pt-4 mt-6 text-xs text-slate-600">
        <div>
          <div className="border-b border-slate-400 h-6 mb-1" />
          <span>Client Confirmation &amp; Date</span>
        </div>
        <div>
          <div className="border-b border-slate-400 h-6 mb-1" />
          <span>Builder / Studio Confirmation &amp; Date</span>
        </div>
      </div>
    </div>
  );
}
