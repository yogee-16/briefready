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
      <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Grounded Project Brief (Zero Silent Assumptions)
            </h3>
            <p className="text-xs text-[#475569]">
              {resolvedFieldCount}/7 pillars filled · Click any row to edit or
              resolve{" "}
              <span className="font-semibold text-[#991B1B]">
                To be confirmed
              </span>{" "}
              manually.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrintBrief}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#4F46E5]/30 bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#4F46E5] hover:bg-[#E0E7FF] transition cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onCopyBriefMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition cursor-pointer"
            >
              {copiedKey === "brief_md" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  Copied Brief MD
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#475569]" />
                  Copy Brief MD
                </>
              )}
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0]/75">
          {briefFields.map((field) => {
            const isEditing = editingFieldId === field.id;
            const isModified = field.value !== field.defaultValue;

            return (
              <div key={field.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {field.label}
                    </span>
                    {field.status === "confirmed" ? (
                      <span className="inline-flex items-center rounded-full bg-[#ECFDF5] border border-[#10B981]/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#065F46]">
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
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset
                      </button>
                    )}
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEditingField(field)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#475569] hover:border-[#4F46E5]/40 hover:text-[#4F46E5] transition cursor-pointer"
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
                      className="w-full rounded-lg border border-[#4F46E5] bg-[#FFFFFF] p-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => commitFieldEdit(field)}
                        className="rounded-lg bg-[#4F46E5] px-3 py-1 text-xs font-semibold text-[#FFFFFF] hover:bg-[#4338CA] cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFieldId(null);
                          setFieldDraft("");
                        }}
                        className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {field.status === "confirmed" ? (
                      <p className="text-xs text-[#0F172A] leading-relaxed">
                        {field.value}
                      </p>
                    ) : (
                      <p className="text-xs text-[#475569] italic">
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
                              className="inline-block rounded bg-[#ECFDF5] border border-[#10B981]/35 px-1.5 py-0.5 text-[11px] font-mono text-[#065F46]"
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
      <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Deliverables Checklist (Confirmed Only)
            </h3>
            <p className="text-xs text-[#475569]">
              Only verified client deliverables appear here — no unconfirmed
              assumptions or excluded items.
            </p>
          </div>
          <span className="rounded-full border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-0.5 text-xs font-bold text-[#0F172A] tabular-nums">
            {checklist.filter((i) => i.checked).length}/{checklist.length} done
          </span>
        </div>

        <div className="p-4 space-y-2.5">
          {checklist.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#EF4444]/50 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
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
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2"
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
                          className="flex-1 rounded-md border border-[#4F46E5] bg-[#FFFFFF] px-2 py-1 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                        />
                        <button
                          type="button"
                          onClick={() => commitChecklistEdit(item.id)}
                          className="rounded-md bg-[#4F46E5] px-2.5 py-1 text-xs font-semibold text-[#FFFFFF] hover:bg-[#4338CA] cursor-pointer"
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
                            className="mt-0.5 text-[#4F46E5] hover:text-[#4338CA] cursor-pointer shrink-0"
                          >
                            {item.checked ? (
                              <CheckSquare className="h-4 w-4" />
                            ) : (
                              <Square className="h-4 w-4 text-[#94A3B8]" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "text-xs font-semibold text-[#0F172A] break-words",
                                item.checked && "line-through text-[#94A3B8]"
                              )}
                            >
                              {item.text}
                            </p>
                            {item.sourceQuote ? (
                              <span className="mt-0.5 inline-block text-[11px] font-mono text-[#065F46]">
                                Quote: &ldquo;{item.sourceQuote}&rdquo;
                              </span>
                            ) : (
                              <span className="mt-0.5 inline-block text-[11px] text-[#475569]">
                                Added manually
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingChecklistItem(item)}
                            aria-label={`Edit deliverable ${item.text}`}
                            className="rounded p-1 text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteChecklistItem(item.id)}
                            aria-label={`Delete deliverable ${item.text}`}
                            className="rounded p-1 text-[#475569] hover:bg-[#FEF2F2] hover:text-[#EF4444] cursor-pointer"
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
              className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#475569]/65 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
            />
            <button
              type="submit"
              disabled={!newDeliverable.trim()}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                newDeliverable.trim()
                  ? "bg-[#4F46E5] text-[#FFFFFF] hover:bg-[#4338CA] cursor-pointer"
                  : "bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed"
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
        <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] mb-2">
            <Ban className="h-4 w-4 text-[#475569]" />
            Confirmed Out-of-Scope Guardrails (Explicitly Excluded by Client)
          </div>
          <ul className="space-y-1.5">
            {result.outOfScope.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-baseline gap-2 text-xs text-[#475569]"
              >
                <span className="font-semibold text-[#0F172A]">
                  • {item.title}
                </span>
                <span className="rounded bg-[#FFFFFF] border border-[#E2E8F0] px-1.5 py-0.5 text-[11px] font-mono text-[#475569]">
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
