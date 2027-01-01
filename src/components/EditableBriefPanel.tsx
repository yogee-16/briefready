"use client";

import React, { useState } from "react";
import {
  Ban,
  Check,
  CheckSquare,
  Copy,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";
import type {
  AnalysisResult,
  DeliverableChecklistItem,
  EditableBriefField,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface EditableBriefPanelProps {
  result: AnalysisResult;
  briefFields: EditableBriefField[];
  onUpdateBriefField: (id: string, value: string, resolved: boolean) => void;
  onResetBriefField: (id: string) => void;
  checklist: DeliverableChecklistItem[];
  onToggleChecklistItem: (id: string) => void;
  onEditChecklistItem: (id: string, text: string) => void;
  onDeleteChecklistItem: (id: string) => void;
  onAddChecklistItem: (text: string) => void;
  onCopyBriefMarkdown: () => void;
  onPrintBrief: () => void;
  copiedKey: string | null;
}

export function EditableBriefPanel({
  result,
  briefFields,
  onUpdateBriefField,
  onResetBriefField,
  checklist,
  onToggleChecklistItem,
  onEditChecklistItem,
  onDeleteChecklistItem,
  onAddChecklistItem,
  onCopyBriefMarkdown,
  onPrintBrief,
  copiedKey,
}: EditableBriefPanelProps) {
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [fieldDraft, setFieldDraft] = useState("");

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemDraft, setItemDraft] = useState("");
  const [newDeliverable, setNewDeliverable] = useState("");

  const startEditingField = (field: EditableBriefField) => {
    setEditingFieldId(field.id);
    setFieldDraft(field.status === "to_be_confirmed" ? "" : field.value);
  };

  const commitFieldEdit = (field: EditableBriefField) => {
    const trimmed = fieldDraft.trim();
    if (!trimmed || trimmed.toLowerCase() === "to be confirmed") {
      onUpdateBriefField(field.id, "To be confirmed", false);
    } else {
      onUpdateBriefField(field.id, trimmed, true);
    }
    setEditingFieldId(null);
    setFieldDraft("");
  };

  const startEditingChecklistItem = (item: DeliverableChecklistItem) => {
    setEditingItemId(item.id);
    setItemDraft(item.text);
  };

  const commitChecklistEdit = (id: string) => {
    const trimmed = itemDraft.trim();
    if (trimmed) {
      onEditChecklistItem(id, trimmed);
    }
    setEditingItemId(null);
    setItemDraft("");
  };

  const handleAddDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;
    onAddChecklistItem(trimmed);
    setNewDeliverable("");
  };

  const resolvedFieldCount = briefFields.filter(
    (f) => f.status === "confirmed"
  ).length;

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      {/* 1. INLINE-EDITABLE GROUNDED BRIEF */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Grounded Project Brief (Zero Silent Assumptions)
            </h3>
            <p className="text-xs text-slate-500">
              {resolvedFieldCount}/7 pillars filled · Click any row to edit or
              resolve{" "}
              <span className="font-semibold text-rose-700">
                To be confirmed
              </span>{" "}
              manually.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrintBrief}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onCopyBriefMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            >
              {copiedKey === "brief_md" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied Brief MD
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Brief MD
                </>
              )}
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {briefFields.map((field) => {
            const isEditing = editingFieldId === field.id;
            const isModified = field.value !== field.defaultValue;

            return (
              <div key={field.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      {field.label}
                    </span>
                    {field.status === "confirmed" ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        {isModified ? "Edited · Confirmed" : "Confirmed"}
                      </span>
                    ) : (
                      <span className="tbc-chip">To be confirmed</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isModified && !isEditing && (
                      <button
                        type="button"
                        onClick={() => onResetBriefField(field.id)}
                        title="Reset to original verified value"
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset
                      </button>
                    )}
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEditingField(field)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        {field.status === "confirmed" ? "Edit" : "Fill In"}
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-1.5 flex flex-col gap-2">
                    <textarea
                      value={fieldDraft}
                      onChange={(e) => setFieldDraft(e.target.value)}
                      rows={2}
                      placeholder="Type the confirmed requirement (or leave blank to keep 'To be confirmed')..."
                      autoFocus
                      className="w-full rounded-lg border border-indigo-300 bg-white p-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => commitFieldEdit(field)}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFieldId(null);
                          setFieldDraft("");
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {field.status === "confirmed" ? (
                      <p className="text-xs text-slate-800 leading-relaxed">
                        {field.value}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 italic">
                        {field.caveat ||
                          "Absent from client message — locked as To be confirmed until clarified."}
                      </p>
                    )}
                    {field.status === "confirmed" &&
                      field.supportingQuotes.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {field.supportingQuotes.map((q, idx) => (
                            <span
                              key={`${field.id}-q-${idx}`}
                              className="inline-block rounded bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 text-[11px] font-mono text-emerald-800"
                            >
                              &ldquo;{q}&rdquo;
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. DELIVERABLES CHECKLIST (CONFIRMED ONLY) */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Deliverables Checklist (Confirmed Only)
            </h3>
            <p className="text-xs text-slate-500">
              Only verified client deliverables appear here — no unconfirmed
              assumptions or excluded items.
            </p>
          </div>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-700 tabular-nums">
            {checklist.filter((i) => i.checked).length}/{checklist.length} done
          </span>
        </div>

        <div className="p-4 space-y-2.5">
          {checklist.length === 0 ? (
            <div className="rounded-lg border border-dashed border-rose-200 bg-rose-50/50 p-3 text-xs text-rose-900">
              <span className="tbc-chip mr-2">To be confirmed</span>
              No concrete deliverables were verified from the client message
              yet. Add deliverables below once confirmed with the client.
            </div>
          ) : (
            <ul className="space-y-2">
              {checklist.map((item) => {
                const isEditing = editingItemId === item.id;
                return (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={itemDraft}
                          onChange={(e) => setItemDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitChecklistEdit(item.id);
                            if (e.key === "Escape") setEditingItemId(null);
                          }}
                          autoFocus
                          className="flex-1 rounded-md border border-indigo-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                        <button
                          type="button"
                          onClick={() => commitChecklistEdit(item.id)}
                          className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start gap-2.5 flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleChecklistItem(item.id)}
                            aria-label={`Toggle ${item.text}`}
                            className="mt-0.5 text-indigo-600 hover:text-indigo-800 cursor-pointer shrink-0"
                          >
                            {item.checked ? (
                              <CheckSquare className="h-4 w-4" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-400" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "text-xs font-semibold text-slate-900 break-words",
                                item.checked && "line-through text-slate-400"
                              )}
                            >
                              {item.text}
                            </p>
                            {item.sourceQuote ? (
                              <span className="mt-0.5 inline-block text-[11px] font-mono text-emerald-700">
                                Quote: &ldquo;{item.sourceQuote}&rdquo;
                              </span>
                            ) : (
                              <span className="mt-0.5 inline-block text-[11px] text-slate-400">
                                Added manually by freelancer
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingChecklistItem(item)}
                            aria-label={`Edit deliverable ${item.text}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteChecklistItem(item.id)}
                            aria-label={`Delete deliverable ${item.text}`}
                            className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {/* Add Custom Deliverable */}
          <form onSubmit={handleAddDeliverable} className="flex gap-2 pt-1">
            <input
              type="text"
              value={newDeliverable}
              onChange={(e) => setNewDeliverable(e.target.value)}
              placeholder="Add a confirmed deliverable to checklist..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={!newDeliverable.trim()}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                newDeliverable.trim()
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

      {/* 3. CONFIRMED OUT-OF-SCOPE GUARDRAILS */}
      {result.outOfScope.length > 0 && (
        <div className="rounded-xl border border-slate-300 bg-slate-100/70 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-2">
            <Ban className="h-4 w-4 text-slate-600" />
            Confirmed Out-of-Scope Guardrails (Explicitly Excluded by Client)
          </div>
          <ul className="space-y-1.5">
            {result.outOfScope.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-baseline gap-2 text-xs text-slate-700"
              >
                <span className="font-semibold text-slate-900">
                  • {item.title}
                </span>
                <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[11px] font-mono text-slate-600">
                  &ldquo;{item.sourceQuote}&rdquo;
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
