import type {
  AnalysisResult,
  ClientQuestionItem,
  DeliverableChecklistItem,
  EditableBriefField,
} from "./types";

const PRIORITY_LABELS: Record<"P0" | "P1" | "P2", string> = {
  P0: "Blocker",
  P1: "Clarification",
  P2: "Alignment",
};

/**
 * Concise, friendly bullet message ready to paste directly into WhatsApp or DM.
 */
export function formatQuestionsForWhatsApp(
  projectTitle: string,
  questions: ClientQuestionItem[]
): string {
  const active = questions.filter((q) => q.included && q.question.trim());
  if (active.length === 0) {
    return `Hi! Thanks for sharing the details for *${projectTitle}*. Everything looks clear on my end — I'll send over the final plan shortly!`;
  }

  const lines = [
    `Hi! Thanks for sharing the details for *${projectTitle}*. Before I put together an accurate quote and timeline, could you clarify ${
      active.length === 1 ? "this quick point" : `these ${active.length} quick points`
    }?`,
    "",
    ...active.map((q, idx) => `${idx + 1}. ${q.question.trim()}`),
    "",
    "Once you confirm these, I'll lock the scope and send over a clear timeline and quote. Thanks!",
  ];

  return lines.join("\n");
}

/**
 * Polite, structured Email draft ready to paste into Gmail / Outlook.
 */
export function formatQuestionsForEmail(
  projectTitle: string,
  questions: ClientQuestionItem[],
  confirmedHighlights: string[],
  outOfScopeNotes: string[]
): string {
  const active = questions.filter((q) => q.included && q.question.trim());
  const lines: string[] = [
    `Subject: Quick clarifications before kicking off — ${projectTitle}`,
    "",
    "Hi there,",
    "",
    `Thanks for reaching out about ${projectTitle}. To make sure we're 100% aligned on scope before quoting and starting work, here is what I've noted so far and a few quick questions:`,
  ];

  if (confirmedHighlights.length > 0) {
    lines.push("", "What I have confirmed from your message:");
    for (const item of confirmedHighlights.slice(0, 5)) {
      lines.push(`- ${item}`);
    }
  }

  if (outOfScopeNotes.length > 0) {
    lines.push("", "Confirmed out of scope for now:");
    for (const note of outOfScopeNotes) {
      lines.push(`- ${note}`);
    }
  }

  if (active.length > 0) {
    lines.push("", "Questions to confirm before we finalize scope & timeline:");
    active.forEach((q, idx) => {
      lines.push(
        `${idx + 1}. [${q.priority} - ${PRIORITY_LABELS[q.priority]}] ${q.question.trim()}`
      );
    });
  }

  lines.push(
    "",
    "Reply inline whenever convenient — once these are confirmed, I'll share the final brief, deliverables checklist, and quote.",
    "",
    "Best regards,"
  );

  return lines.join("\n");
}

/**
 * Markdown client questions list (Notion / Linear / Slack / GitHub friendly).
 */
export function formatQuestionsForMarkdown(
  projectTitle: string,
  questions: ClientQuestionItem[]
): string {
  const active = questions.filter((q) => q.included && q.question.trim());
  const lines = [
    `## Client Follow-Up Questions — ${projectTitle}`,
    "",
    ...(active.length > 0
      ? active.map(
          (q) =>
            `- **[${q.priority} · ${PRIORITY_LABELS[q.priority]}]** ${q.question.trim()}`
        )
      : ["_All kickoff questions resolved._"]),
  ];
  return lines.join("\n");
}

/**
 * Complete Grounded Project Brief + Deliverables Checklist + Out-of-Scope + Questions in Markdown.
 * Preserves "To be confirmed" markers cleanly for zero silent assumptions.
 */
export function formatFullBriefMarkdown(
  result: AnalysisResult,
  briefFields: EditableBriefField[],
  checklist: DeliverableChecklistItem[],
  questions: ClientQuestionItem[]
): string {
  const activeQuestions = questions.filter(
    (q) => q.included && q.question.trim()
  );

  const lines: string[] = [
    `# Project Brief: ${result.projectTitle}`,
    "",
    `> **Brief Readiness:** ${result.readinessScore}% (${result.pillarCounts.confirmed}/7 pillars confirmed · ${result.pillarCounts.unclear} unclear · ${result.pillarCounts.missing} missing)  `,
    `> **Grounded by BriefReady:** Unresolved fields remain explicitly marked \`To be confirmed\`.`,
    "",
    "## 1. Grounded Project Brief",
    "",
  ];

  for (const field of briefFields) {
    const badge =
      field.status === "confirmed" ? "[Confirmed]" : "`To be confirmed`";
    const textValue =
      field.status === "confirmed" ? field.value : "`To be confirmed`";
    const quoteSuffix =
      field.supportingQuotes.length > 0
        ? ` _(Quotes: ${field.supportingQuotes.map((q) => `"${q}"`).join(", ")})_`
        : "";
    const caveatSuffix = field.caveat ? ` _(${field.caveat})_` : "";
    lines.push(
      `- **${field.label}:** ${
        field.status === "confirmed" ? `${textValue} ${badge}` : badge
      }${quoteSuffix}${caveatSuffix}`
    );
  }

  lines.push("", "## 2. Deliverables Checklist (Confirmed Only)", "");
  if (checklist.length > 0) {
    for (const item of checklist) {
      const box = item.checked ? "x" : " ";
      const quote = item.sourceQuote ? ` _(Quote: "${item.sourceQuote}")_` : "";
      lines.push(`- [${box}] ${item.text}${quote}`);
    }
  } else {
    lines.push("- [ ] `To be confirmed` — No confirmed deliverables locked yet.");
  }

  if (result.outOfScope.length > 0) {
    lines.push("", "## 3. Confirmed Out-of-Scope", "");
    for (const item of result.outOfScope) {
      lines.push(`- **Excluded:** ${item.title} _(Quote: "${item.sourceQuote}")_`);
    }
  }

  lines.push("", "## 4. Prioritized Client Follow-Up Questions", "");
  if (activeQuestions.length > 0) {
    for (const q of activeQuestions) {
      lines.push(
        `- **[${q.priority} · ${PRIORITY_LABELS[q.priority]}]** ${q.question.trim()}`
      );
    }
  } else {
    lines.push("- None — all kickoff decisions confirmed.");
  }

  return lines.join("\n");
}
