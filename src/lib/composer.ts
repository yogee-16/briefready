import {
  PILLAR_KEYS,
  PILLAR_METADATA,
  type AnalysisResult,
  type ClientQuestionItem,
  type DeliverableChecklistItem,
  type EditableBriefField,
  type HighlightSpan,
  type PillarAudit,
  type PillarKey,
  type RawModelQuestion,
  type Stage0ScanResult,
  type VerificationMetrics,
  type VerifiedClaim,
} from "./types";
import { locateQuoteSpan, type Stage2VerificationOutput } from "./verifier";

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "your",
  "will",
  "need",
  "want",
  "have",
  "should",
  "could",
  "would",
  "about",
  "into",
  "also",
  "just",
  "they",
  "them",
  "what",
  "when",
  "where",
  "which",
  "does",
  "dont",
  "don't",
  "none",
  "skip",
  "without",
  "needed",
  "required",
  "included",
]);

function extractTopicTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

/**
 * Checks whether a candidate follow-up question redundantly asks about something
 * the client already explicitly marked as Confirmed Out-of-Scope.
 */
function overlapsOutOfScope(
  question: string,
  outOfScopeClaims: VerifiedClaim[]
): boolean {
  if (outOfScopeClaims.length === 0) return false;
  const qLower = question.toLowerCase();

  // Direct domain keyword matching for common out-of-scope topics
  const outTopics = outOfScopeClaims.flatMap((c) =>
    extractTopicTokens(`${c.title} ${c.sourceQuote} ${c.statement}`)
  );
  const uniqueTopics = [...new Set(outTopics)];

  for (const topic of uniqueTopics) {
    // Only suppress if the question specifically asks whether to include that excluded topic
    if (
      qLower.includes(topic) &&
      /\b(?:do you need|should we include|will you need|need an?|want an?|include|add|integrate|support)\b/i.test(
        qLower
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Computes non-overlapping character highlight spans for the Left Pane Verbatim Viewer.
 * Priority: Confirmed & Confirmed Out-of-Scope spans first, then Unclear claims,
 * then Stage 0 vague terms that don't overlap already highlighted spans.
 */
function buildHighlightSpans(
  rawText: string,
  verifiedClaims: VerifiedClaim[],
  stage0: Stage0ScanResult
): HighlightSpan[] {
  interface CandidateSpan {
    id: string;
    start: number;
    end: number;
    kind: HighlightSpan["kind"];
    claimId: string;
    label: string;
    priority: number;
  }

  const candidates: CandidateSpan[] = [];

  for (const claim of verifiedClaims) {
    if (!claim.span) continue;
    const { start, end } = claim.span;
    if (start < 0 || end <= start || end > rawText.length) continue;

    candidates.push({
      id: `span-${claim.id}`,
      start,
      end,
      kind: claim.status,
      claimId: claim.id,
      label: `${PILLAR_METADATA[claim.pillar].shortLabel}: ${claim.title}`,
      priority:
        claim.status === "confirmed"
          ? 3
          : claim.status === "confirmed_out_of_scope"
          ? 2
          : 1,
    });
  }

  for (const vague of stage0.vagueTerms) {
    candidates.push({
      id: `span-${vague.id}`,
      start: vague.start,
      end: vague.end,
      kind: "unclear",
      claimId: vague.id,
      label: `Vague term: "${vague.matchedText}"`,
      priority: 0,
    });
  }

  // Sort by highest priority first, then shorter/tighter spans for precise phrase highlights,
  // then earlier position.
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = a.end - a.start - (b.end - b.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: HighlightSpan[] = [];

  for (const cand of candidates) {
    // Merge exact same span
    const exactMatch = accepted.find(
      (s) => s.start === cand.start && s.end === cand.end
    );
    if (exactMatch) {
      if (!exactMatch.claimIds.includes(cand.claimId)) {
        exactMatch.claimIds.push(cand.claimId);
      }
      continue;
    }

    const overlaps = accepted.some(
      (s) => cand.start < s.end && cand.end > s.start
    );
    if (!overlaps) {
      accepted.push({
        id: cand.id,
        start: cand.start,
        end: cand.end,
        text: rawText.slice(cand.start, cand.end),
        kind: cand.kind,
        claimIds: [cand.claimId],
        label: cand.label,
      });
    }
  }

  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}

/**
 * Deterministic 7-Pillar Audit & Readiness Scorer.
 * Guarantees readinessScore === Math.round((confirmedPillars / 7) * 100) with zero LLM guesswork.
 */
function buildPillarAudits(verifiedClaims: VerifiedClaim[]): {
  pillars: PillarAudit[];
  pillarCounts: { confirmed: number; unclear: number; missing: number; total: 7 };
  readinessScore: number;
} {
  const pillars: PillarAudit[] = PILLAR_KEYS.map((key) => {
    const meta = PILLAR_METADATA[key];
    const allForPillar = verifiedClaims.filter((c) => c.pillar === key);
    const positiveConfirmed = allForPillar.filter(
      (c) => c.status === "confirmed"
    );
    const outOfScope = allForPillar.filter(
      (c) => c.status === "confirmed_out_of_scope"
    );
    const unclear = allForPillar.filter((c) => c.status === "unclear");

    let status: "confirmed" | "unclear" | "missing";
    if (positiveConfirmed.length > 0) {
      status = "confirmed";
    } else if (unclear.length > 0) {
      status = "unclear";
    } else if (
      outOfScope.length > 0 &&
      (key === "budget_constraints" || key === "definition_of_done")
    ) {
      // Explicit constraint boundaries like "no fixed budget cap" / "no revisions"
      status = "confirmed";
    } else {
      status = "missing";
    }

    return {
      pillar: key,
      label: meta.label,
      shortLabel: meta.shortLabel,
      status,
      claims: [...positiveConfirmed, ...unclear],
      outOfScopeClaims: outOfScope,
      missingReason: status === "missing" ? meta.defaultMissingPrompt : null,
    };
  });

  const confirmed = pillars.filter((p) => p.status === "confirmed").length;
  const unclear = pillars.filter((p) => p.status === "unclear").length;
  const missing = pillars.filter((p) => p.status === "missing").length;
  const readinessScore = Math.round((confirmed / 7) * 100);

  return {
    pillars,
    pillarCounts: { confirmed, unclear, missing, total: 7 },
    readinessScore,
  };
}

/**
 * Builds the Grounded Editable Brief (strictly Confirmed items only;
 * every Unclear or Missing pillar stays explicitly stamped "To be confirmed").
 */
function buildBriefFields(pillars: PillarAudit[]): EditableBriefField[] {
  return pillars.map((audit) => {
    const meta = PILLAR_METADATA[audit.pillar];
    const confirmedClaims = audit.claims.filter((c) => c.status === "confirmed");
    const unclearClaims = audit.claims.filter((c) => c.status === "unclear");

    if (confirmedClaims.length > 0) {
      // Anchor Confirmed brief fields directly to the client's verified verbatim wording
      // so no ungrounded paraphrase can silently enter the brief.
      const value = confirmedClaims
        .map((c) => `"${c.sourceQuote}"`)
        .join(" · ");
      const caveat =
        unclearClaims.length > 0
          ? `Also mentioned vaguely: ${unclearClaims
              .map((u) => `"${u.sourceQuote}"`)
              .join(", ")}`
          : undefined;
      return {
        id: `brief-${audit.pillar}`,
        pillar: audit.pillar,
        label: meta.briefFieldLabel,
        value,
        defaultValue: value,
        status: "confirmed",
        supportingQuotes: confirmedClaims.map((c) => c.sourceQuote),
        caveat,
      };
    }

    const caveat =
      unclearClaims.length > 0
        ? `Client wrote ${unclearClaims
            .map((u) => `"${u.sourceQuote}"`)
            .slice(0, 2)
            .join(", ")} — needs confirmation`
        : undefined;

    return {
      id: `brief-${audit.pillar}`,
      pillar: audit.pillar,
      label: meta.briefFieldLabel,
      value: "To be confirmed",
      defaultValue: "To be confirmed",
      status: "to_be_confirmed",
      supportingQuotes: [],
      caveat,
    };
  });
}

/**
 * Builds the Confirmed-Only Deliverables Checklist.
 * NEVER includes Unclear guesses or Confirmed Out-of-Scope exclusions.
 */
function buildDeliverablesChecklist(
  verifiedClaims: VerifiedClaim[]
): DeliverableChecklistItem[] {
  const confirmedDeliverables = verifiedClaims.filter(
    (c) =>
      c.status === "confirmed" &&
      (c.isDeliverable ||
        c.pillar === "deliverables" ||
        c.pillar === "features")
  );

  const items: DeliverableChecklistItem[] = confirmedDeliverables.map((c) => ({
    id: `chk-${c.id}`,
    text: c.sourceQuote,
    sourceQuote: c.sourceQuote,
    checked: false,
    isConfirmed: true,
  }));

  return items;
}

/**
 * Builds 3-6 prioritized P0/P1/P2 Client Questions:
 * - Suppresses any question asking about a Confirmed Out-of-Scope exclusion.
 * - Ensures critical missing/unclear pillars and style flags are covered concisely.
 */
function buildClientQuestions(
  rawQuestions: RawModelQuestion[],
  pillars: PillarAudit[],
  outOfScope: VerifiedClaim[],
  styleFlags: Stage0ScanResult["vagueTerms"]
): {
  questions: ClientQuestionItem[];
  suppressedOutOfScopeQuestions: number;
} {
  let suppressedOutOfScopeQuestions = 0;
  const accepted: ClientQuestionItem[] = [];
  const coveredPillars = new Set<PillarKey>();

  const priorityOrder: Record<"P0" | "P1" | "P2", number> = {
    P0: 0,
    P1: 1,
    P2: 2,
  };

  // 1. Filter model-proposed questions (drop redundant out-of-scope or already-confirmed pillars)
  for (let i = 0; i < rawQuestions.length; i++) {
    const q = rawQuestions[i];
    if (overlapsOutOfScope(q.question, outOfScope)) {
      suppressedOutOfScopeQuestions++;
      continue;
    }

    const pillarAudit = pillars.find((p) => p.pillar === q.pillar);
    // Keep if the pillar is missing/unclear, OR if it asks for visual references for style flags
    const isStyleClarification =
      styleFlags.length > 0 &&
      /(?:example|reference|modern|clean|simple|look|style|brand|design)/i.test(
        q.question
      );
    if (pillarAudit && pillarAudit.status === "confirmed" && !isStyleClarification) {
      continue;
    }

    const normalizedQ = q.question.trim().toLowerCase();
    if (
      accepted.some(
        (existing) => existing.question.trim().toLowerCase() === normalizedQ
      )
    ) {
      continue;
    }

    accepted.push({
      id: q.id || `q-${i + 1}`,
      priority: q.priority,
      pillar: q.pillar,
      question: q.question.trim(),
      whyItMatters:
        q.whyItMatters?.trim() ||
        `Resolves ${PILLAR_METADATA[q.pillar].shortLabel} before quoting.`,
      relatedQuote: q.relatedQuote?.trim() || undefined,
      included: true,
    });
    coveredPillars.add(q.pillar);
  }

  // 2. Deterministically fill critical missing/unclear pillars if model omitted them
  const unresolvedPillars = pillars.filter((p) => p.status !== "confirmed");

  for (const unresolved of unresolvedPillars) {
    if (accepted.length >= 6) break;
    if (coveredPillars.has(unresolved.pillar)) continue;

    const meta = PILLAR_METADATA[unresolved.pillar];
    const unclearQuotes = unresolved.claims
      .filter((c) => c.status === "unclear")
      .map((c) => `"${c.sourceQuote}"`);

    let question = meta.defaultQuestion;
    if (unresolved.pillar === "timeline" && unclearQuotes.length > 0) {
      question = `What concrete target launch date does ${unclearQuotes[0]} mean for you?`;
    } else if (
      unresolved.pillar === "budget_constraints" &&
      unclearQuotes.length > 0
    ) {
      const rawQuote = unresolved.claims[0]?.sourceQuote ?? "";
      const hasCurrencyAlready = /(?:₹|\$|€|£|\b(?:inr|usd|eur|gbp|rs\.?|rupees|dollars)\b)/i.test(
        rawQuote
      );
      question = hasCurrencyAlready
        ? `Could you confirm whether ${unclearQuotes[0]} is a hard maximum budget cap or a flexible estimate?`
        : `Could you confirm your exact budget cap (including currency) for ${unclearQuotes[0]}?`;
    }

    if (overlapsOutOfScope(question, outOfScope)) {
      suppressedOutOfScopeQuestions++;
      continue;
    }

    // Avoid duplicating a model question that already covers the same topic under an adjacent pillar
    const qTokens = new Set(extractTopicTokens(question));
    const hasSemanticDuplicate = accepted.some((existing) => {
      const existingTokens = extractTopicTokens(existing.question);
      const overlap = existingTokens.filter((t) => qTokens.has(t)).length;
      return overlap >= 2;
    });
    if (hasSemanticDuplicate) {
      continue;
    }

    accepted.push({
      id: `q-auto-${unresolved.pillar}`,
      priority: meta.defaultQuestionPriority,
      pillar: unresolved.pillar,
      question,
      whyItMatters:
        unresolved.status === "unclear"
          ? `Clarifies vague wording in ${meta.shortLabel}.`
          : `Missing decision: ${meta.defaultMissingPrompt}.`,
      relatedQuote: unresolved.claims[0]?.sourceQuote,
      included: true,
    });
    coveredPillars.add(unresolved.pillar);
  }

  // 3. Ensure subjective style words get a P1 reference question if room allows
  if (
    styleFlags.length > 0 &&
    accepted.length < 6 &&
    !accepted.some((q) =>
      /(?:example|reference|style|look|modern|clean|simple)/i.test(q.question)
    )
  ) {
    const firstStyle = styleFlags[0];
    accepted.push({
      id: `q-style-${firstStyle.term}`,
      priority: "P1",
      pillar: "deliverables",
      question: firstStyle.suggestedQuestion,
      whyItMatters: `Translates subjective term "${firstStyle.matchedText}" into concrete visual criteria.`,
      relatedQuote: firstStyle.matchedText,
      included: true,
    });
  }

  accepted.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  // Keep concise high-reply list (max 6 questions)
  const finalQuestions = accepted.slice(0, 6);

  return {
    questions: finalQuestions,
    suppressedOutOfScopeQuestions,
  };
}

/**
 * Stage 3: Composes the complete verified AnalysisResult from Stages 0, 1, and 2.
 */
export function composeVerifiedAnalysis(params: {
  rawText: string;
  projectTitle: string;
  stage0: Stage0ScanResult;
  stage2: Stage2VerificationOutput;
  rawQuestions: RawModelQuestion[];
  mode: "gemini_verified" | "stage0_fallback";
  modelUsed: string | null;
  fallbackReason: string | null;
  repairAttempted: boolean;
  schemaRetryAttempted: boolean;
  pipelineLatencyMs: number;
}): AnalysisResult {
  const {
    rawText,
    projectTitle,
    stage0,
    stage2,
    rawQuestions,
    mode,
    modelUsed,
    fallbackReason,
    repairAttempted,
    schemaRetryAttempted,
    pipelineLatencyMs,
  } = params;

  const verifiedClaims = stage2.verifiedClaims;
  const outOfScope = verifiedClaims.filter(
    (c) => c.status === "confirmed_out_of_scope"
  );
  const styleFlags = stage0.vagueTerms.filter(
    (v) => v.category === "subjective_style"
  );

  const { pillars, pillarCounts, readinessScore } =
    buildPillarAudits(verifiedClaims);
  const highlights = buildHighlightSpans(rawText, verifiedClaims, stage0);
  const briefFields = buildBriefFields(pillars);
  const checklist = buildDeliverablesChecklist(verifiedClaims);
  const { questions, suppressedOutOfScopeQuestions } = buildClientQuestions(
    rawQuestions,
    pillars,
    outOfScope,
    styleFlags
  );

  const metrics: VerificationMetrics = {
    mode,
    modelUsed,
    fallbackReason,
    repairAttempted,
    schemaRetryAttempted,
    totalProposedClaims: stage2.stats.totalProposedClaims,
    verifiedConfirmedCount: stage2.stats.verifiedConfirmedCount,
    confirmedOutOfScopeCount: stage2.stats.confirmedOutOfScopeCount,
    unclearCount: stage2.stats.unclearCount,
    downgradedCount: stage2.stats.downgradedCount,
    reclassifiedNegationCount: stage2.stats.reclassifiedNegationCount,
    entityDriftBlockedCount: stage2.stats.entityDriftBlockedCount,
    unverifiedQuoteBlockedCount: stage2.stats.unverifiedQuoteBlockedCount,
    suppressedOutOfScopeQuestions,
    vagueTermsFlagged: stage0.vagueTerms.length,
    promptInjectionDetected: stage0.hasPromptInjectionSignal,
    pipelineLatencyMs,
  };

  return {
    id: `br-${Date.now()}`,
    analyzedAt: new Date().toISOString(),
    rawText,
    projectTitle: projectTitle.trim() || "Client Project Request",
    readinessScore,
    pillarCounts,
    stage0,
    pillars,
    claims: verifiedClaims,
    outOfScope,
    styleFlags,
    highlights,
    briefFields,
    checklist,
    questions,
    metrics,
  };
}

/**
 * Stage 0 Deterministic Offline Fallback Composer.
 * Guarantees the app NEVER crashes if GEMINI_API_KEY is missing, rate-limited,
 * or unreachable — still flags every vague term, explicit negation, and soft date/budget,
 * and produces a complete 7-pillar "To be confirmed" brief & question list.
 */
export function buildStage0FallbackAnalysis(
  rawText: string,
  stage0: Stage0ScanResult,
  fallbackReason: string,
  pipelineLatencyMs: number
): AnalysisResult {
  const claims: VerifiedClaim[] = [];
  let claimSeq = 1;

  // 1. Ultra-conservative deliverable detection ONLY for explicit noun phrases present verbatim
  // Covers web/app engineering AND creative/design/video freelance verticals
  const deliverableMatch = rawText.match(
    /\b(?:landing\s+page|website|web\s+app|mobile\s+app|android\s+(?:mobile\s+)?app|ios\s+(?:mobile\s+)?app|e-?commerce\s+store|portfolio\s+site|dashboard|brand\s+identity|pitch\s+deck|promo\s+video|video\s+edit(?:ing)?|social\s+media\s+kit|packaging\s+design|figma\s+prototype|brochure|logo)\b/i
  );
  if (deliverableMatch) {
    const loc = locateQuoteSpan(rawText, deliverableMatch[0]);
    if (loc) {
      claims.push({
        id: `s0-claim-${claimSeq++}`,
        pillar: "deliverables",
        status: "confirmed",
        originalProposedStatus: "confirmed",
        title: `Build ${loc.matchedText}`,
        statement: `Client explicitly requests a ${loc.matchedText}.`,
        sourceQuote: loc.matchedText,
        matchedText: loc.matchedText,
        span: { start: loc.start, end: loc.end },
        ambiguityReason: "",
        isDeliverable: true,
        verificationBadge: "exact_substring",
        verificationNote: "Exact verbatim deliverable matched by Stage 0 pre-scanner.",
        wasDowngraded: false,
        wasReclassifiedOutOfScope: false,
        driftedEntities: [],
      });
    }
  }

  // 2. Explicit negations from Stage 0 -> Confirmed Out-of-Scope
  for (const cue of stage0.cues) {
    if (cue.kind === "negation_cue") {
      claims.push({
        id: `s0-claim-${claimSeq++}`,
        pillar: "features",
        status: "confirmed_out_of_scope",
        originalProposedStatus: "confirmed_out_of_scope",
        title: `Excluded: ${cue.matchedText}`,
        statement: `Client explicitly excluded this item ("${cue.matchedText}").`,
        sourceQuote: cue.matchedText,
        matchedText: cue.matchedText,
        span: { start: cue.start, end: cue.end },
        ambiguityReason: "",
        isDeliverable: false,
        verificationBadge: "reclassified_out_of_scope",
        verificationNote: "Detected explicit client negation in Stage 0 pre-scanner.",
        wasDowngraded: false,
        wasReclassifiedOutOfScope: true,
        driftedEntities: [],
      });
    }
  }

  // 3. Timeline cues: concrete calendar date with NO soft modifier -> Confirmed; otherwise Unclear
  const softTimelineHit = stage0.vagueTerms.find(
    (v) => v.category === "soft_timeline"
  );
  const dateCue = stage0.cues.find((c) => c.kind === "date_cue");
  if (softTimelineHit || dateCue) {
    const target = dateCue ?? softTimelineHit!;
    const clause = rawText.slice(
      Math.max(0, target.start - 24),
      Math.min(rawText.length, target.end + 28)
    );
    const hasSoft =
      Boolean(softTimelineHit) ||
      /\b(?:if\s+possible|maybe|perhaps|ideally|hopefully|could\s+be|might\s+be|not\s+sure|asap|quickly|soon|around)\b/i.test(
        clause
      );
    const isConcreteCalendarDate =
      Boolean(dateCue) &&
      /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{4}|\d{1,2}\/\d{1,2})/i.test(
        target.matchedText
      );

    if (isConcreteCalendarDate && !hasSoft) {
      claims.push({
        id: `s0-claim-${claimSeq++}`,
        pillar: "timeline",
        status: "confirmed",
        originalProposedStatus: "confirmed",
        title: `Deadline: ${target.matchedText}`,
        statement: `Client stated target date "${target.matchedText}".`,
        sourceQuote: target.matchedText,
        matchedText: target.matchedText,
        span: { start: target.start, end: target.end },
        ambiguityReason: "",
        isDeliverable: false,
        verificationBadge: "exact_substring",
        verificationNote: "Concrete calendar date verified by Stage 0 pre-scanner.",
        wasDowngraded: false,
        wasReclassifiedOutOfScope: false,
        driftedEntities: [],
      });
    } else {
      claims.push({
        id: `s0-claim-${claimSeq++}`,
        pillar: "timeline",
        status: "unclear",
        originalProposedStatus: "unclear",
        title: `Tentative timeline: "${target.matchedText}"`,
        statement: `Client mentioned "${target.matchedText}" without a confirmed hard deadline.`,
        sourceQuote: target.matchedText,
        matchedText: target.matchedText,
        span: { start: target.start, end: target.end },
        ambiguityReason: `Soft or tentative timeline phrasing ("${target.matchedText}") needs a concrete calendar launch date.`,
        isDeliverable: false,
        verificationBadge: "stage0_lexicon",
        verificationNote: "Flagged deterministically by Stage 0 Pre-Scanner.",
        wasDowngraded: false,
        wasReclassifiedOutOfScope: false,
        driftedEntities: [],
      });
    }
  }

  // 4. Budget cues: concrete amount WITH currency & NO approximation -> Confirmed; otherwise Unclear
  const budgetCue = stage0.cues.find((c) => c.kind === "budget_cue");
  const approxBudgetHit = stage0.vagueTerms.find(
    (v) => v.category === "approximate_budget"
  );
  if (budgetCue || approxBudgetHit) {
    const target = budgetCue ?? approxBudgetHit!;
    const missingCurrency = budgetCue && !budgetCue.hasCurrency;
    const isApprox = Boolean(budgetCue?.isApproximate || approxBudgetHit);

    if (budgetCue && budgetCue.hasCurrency && !isApprox) {
      claims.push({
        id: `s0-claim-${claimSeq++}`,
        pillar: "budget_constraints",
        status: "confirmed",
        originalProposedStatus: "confirmed",
        title: `Budget: ${target.matchedText}`,
        statement: `Client stated budget "${target.matchedText}".`,
        sourceQuote: target.matchedText,
        matchedText: target.matchedText,
        span: { start: target.start, end: target.end },
        ambiguityReason: "",
        isDeliverable: false,
        verificationBadge: "exact_substring",
        verificationNote: "Explicit budget with currency verified by Stage 0 pre-scanner.",
        wasDowngraded: false,
        wasReclassifiedOutOfScope: false,
        driftedEntities: [],
      });
    } else {
      claims.push({
        id: `s0-claim-${claimSeq++}`,
        pillar: "budget_constraints",
        status: "unclear",
        originalProposedStatus: "unclear",
        title: missingCurrency
          ? `Budget missing currency: "${target.matchedText}"`
          : `Approximate budget: "${target.matchedText}"`,
        statement: `Client mentioned "${target.matchedText}" without a confirmed hard cap.`,
        sourceQuote: target.matchedText,
        matchedText: target.matchedText,
        span: { start: target.start, end: target.end },
        ambiguityReason: missingCurrency
          ? `"${target.matchedText}" omits currency and hard cap.`
          : `"${target.matchedText}" is approximate or tentative — confirm hard budget cap.`,
        isDeliverable: false,
        verificationBadge: "stage0_lexicon",
        verificationNote: "Flagged deterministically by Stage 0 Pre-Scanner.",
        wasDowngraded: false,
        wasReclassifiedOutOfScope: false,
        driftedEntities: [],
      });
    }
  }

  const stage2Stub: Stage2VerificationOutput = {
    verifiedClaims: claims,
    repairIssues: [],
    stats: {
      totalProposedClaims: claims.length,
      verifiedConfirmedCount: claims.filter((c) => c.status === "confirmed")
        .length,
      confirmedOutOfScopeCount: claims.filter(
        (c) => c.status === "confirmed_out_of_scope"
      ).length,
      unclearCount: claims.filter((c) => c.status === "unclear").length,
      downgradedCount: 0,
      reclassifiedNegationCount: claims.filter(
        (c) => c.status === "confirmed_out_of_scope"
      ).length,
      entityDriftBlockedCount: 0,
      unverifiedQuoteBlockedCount: 0,
    },
  };

  return composeVerifiedAnalysis({
    rawText,
    projectTitle: deliverableMatch
      ? `${deliverableMatch[0].replace(/^\w/, (c) => c.toUpperCase())} Brief`
      : "Client Project Request",
    stage0,
    stage2: stage2Stub,
    rawQuestions: [],
    mode: "stage0_fallback",
    modelUsed: null,
    fallbackReason,
    repairAttempted: false,
    schemaRetryAttempted: false,
    pipelineLatencyMs,
  });
}
