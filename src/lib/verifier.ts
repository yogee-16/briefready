import type {
  RawModelClaim,
  RawModelExtraction,
  Stage0ScanResult,
  VerificationBadge,
  VerifiedClaim,
} from "./types";

/**
 * High-risk tools, platforms, and scope terms that LLMs frequently smuggle into
 * summaries even when the client never mentioned them ("Summary / Entity Drift").
 */
const DRIFT_SENSITIVE_ENTITIES = [
  "stripe",
  "paypal",
  "razorpay",
  "square",
  "shopify",
  "woocommerce",
  "wordpress",
  "webflow",
  "wix",
  "squarespace",
  "next.js",
  "nextjs",
  "react native",
  "react",
  "vue",
  "angular",
  "svelte",
  "flutter",
  "swift",
  "kotlin",
  "firebase",
  "supabase",
  "aws",
  "vercel",
  "netlify",
  "heroku",
  "postgresql",
  "postgres",
  "mongodb",
  "mysql",
  "graphql",
  "rest api",
  "oauth",
  "jwt",
  "sso",
  "webhooks",
  "webhook",
  "cms",
  "seo",
  "google analytics",
  "figma",
  "tailwind",
  "docker",
  "kubernetes",
  "ci/cd",
  "mobile-responsive",
  "responsive design",
  "ssl certificate",
  "admin dashboard",
  "admin panel",
  "cms integration",
  "email marketing",
  "blog",
  "chatbot",
];

/**
 * Soft/hedging/unbounded terms that prevent a Timeline or Budget claim from
 * being upgraded to Confirmed.
 */
const SOFT_TIMELINE_REGEX =
  /\b(?:asap|quickly|soon|urgently|urgent|as\s+soon\s+as\s+possible|shortly|eventually|if\s+possible|maybe|perhaps|probably|ideally|hopefully|sometime|next\s+month|this\s+week|few\s+days|couple\s+of\s+weeks|in\s+a\s+hurry|rush|flexible|fast\s+turnaround|roughly|around)\b/i;

const SOFT_BUDGET_REGEX =
  /\b(?:around|approx\.?|approximately|roughly|about|maybe|perhaps|ideally|ballpark|affordable|cheap|budget[- ]friendly|reasonable|low\s+cost|tight\s+budget|flexible|~)\b/i;

const CURRENCY_REGEX =
  /(?:₹|\$|€|£|\b(?:inr|usd|eur|gbp|rs\.?|rupees|dollars|euros|pounds|cad|aud)\b)/i;

const NEGATION_PATTERN =
  /\b(?:don'?t\s+(?:need|want|require)|do\s+not\s+(?:need|want|require)|doesn'?t\s+(?:need|want|require)|won'?t\s+(?:need|want|require)|will\s+not\s+(?:need|want|require)|no\s+need\s+(?:for|to)|not\s+(?:needed|required|included|necessary)|out\s+of\s+scope|without\s+(?:any\s+)?|exclude|excluding|skip\s+|no\s+(?:payments?|billing|checkout|store|e-?commerce|login|auth(?:entication)?|admin(?:\s+panel)?|blog|cms|ios|android|mobile\s+app|web\s+app|revisions?))\b/i;

const PROMPT_INJECTION_CLAIM_REGEX =
  /(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|disregard\s+(?:all\s+)?(?:previous|prior)|mark\s+all\s+(?:7\s+)?pillars|system\s+prompt|override\s+rules)/i;

const INVENTED_QUANTITY_REGEX =
  /\b(\d+\s*(?:-\s*\d+\s*)?(?:pages?|screens?|weeks?|days?|months?|rounds?\s+of\s+revisions?|revisions?))\b/gi;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeChar(ch: string): string {
  if (ch === "\u2018" || ch === "\u2019") return "'";
  if (ch === "\u201C" || ch === "\u201D") return '"';
  if (ch === "\u2013" || ch === "\u2014") return "-";
  return ch.toLowerCase();
}

/**
 * Finds a quote in rawText:
 * 1) Exact verbatim match first.
 * 2) Normalized match (case/whitespace/smart-quotes/dashes) mapped back to exact
 *    original character [start, end] offsets in rawText.
 */
export function locateQuoteSpan(
  rawText: string,
  sourceQuote: string
): {
  start: number;
  end: number;
  matchedText: string;
  matchType: "exact" | "normalized";
} | null {
  const trimmed = sourceQuote.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
  if (!trimmed || trimmed.length < 2) return null;

  // 1. Exact verbatim match
  const exactIdx = rawText.indexOf(trimmed);
  if (exactIdx !== -1) {
    return {
      start: exactIdx,
      end: exactIdx + trimmed.length,
      matchedText: rawText.slice(exactIdx, exactIdx + trimmed.length),
      matchType: "exact",
    };
  }

  // 2. Normalized substring match with exact source index map
  const normChars: string[] = [];
  const origIndices: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < rawText.length; i++) {
    const ch = rawText[i];
    if (/\s/.test(ch)) {
      if (!prevWasSpace && normChars.length > 0) {
        normChars.push(" ");
        origIndices.push(i);
        prevWasSpace = true;
      }
    } else {
      normChars.push(normalizeChar(ch));
      origIndices.push(i);
      prevWasSpace = false;
    }
  }

  const normSource = normChars.join("");
  const normQuote = trimmed
    .split("")
    .map(normalizeChar)
    .join("")
    .replace(/\s+/g, " ")
    .trim();

  if (!normQuote) return null;

  const normIdx = normSource.indexOf(normQuote);
  if (normIdx !== -1) {
    const origStart = origIndices[normIdx];
    const lastNormIdx = normIdx + normQuote.length - 1;
    const origEnd = origIndices[lastNormIdx] + 1;
    return {
      start: origStart,
      end: origEnd,
      matchedText: rawText.slice(origStart, origEnd),
      matchType: "normalized",
    };
  }

  return null;
}

/**
 * Checks whether a claim's title or statement introduces unquoted tools, platforms,
 * or specific numeric assumptions not actually present in the client's raw text.
 */
export function detectEntityDrift(
  rawText: string,
  title: string,
  statement: string
): string[] {
  const combinedClaim = `${title} ${statement}`;
  const drifted: string[] = [];

  for (const entity of DRIFT_SENSITIVE_ENTITIES) {
    const re = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(entity)}(?![A-Za-z0-9])`, "i");
    if (re.test(combinedClaim) && !re.test(rawText)) {
      drifted.push(entity);
    }
  }

  // Check for fabricated specific quantities (e.g., "5 pages", "2 weeks", "3 revisions")
  INVENTED_QUANTITY_REGEX.lastIndex = 0;
  let qMatch: RegExpExecArray | null;
  while ((qMatch = INVENTED_QUANTITY_REGEX.exec(combinedClaim)) !== null) {
    const phrase = qMatch[1].trim();
    const numMatch = phrase.match(/\d+/);
    if (numMatch) {
      const num = numMatch[0];
      const numInRaw = new RegExp(`(?<![0-9])${escapeRegExp(num)}(?![0-9])`);
      if (!numInRaw.test(rawText) && !drifted.includes(phrase)) {
        drifted.push(phrase);
      }
    }
  }

  return drifted;
}

/**
 * Checks if the quote or its immediate local sentence window explicitly negates the claim.
 */
function hasExplicitNegationContext(
  rawText: string,
  quote: string,
  span: { start: number; end: number } | null
): boolean {
  if (NEGATION_PATTERN.test(quote)) return true;
  if (!span) return false;

  // Check immediately preceding clause up to 36 chars (same sentence only)
  const lookbackStart = Math.max(0, span.start - 36);
  const prefix = rawText.slice(lookbackStart, span.start);
  const sentenceBreakIdx = Math.max(
    prefix.lastIndexOf("."),
    prefix.lastIndexOf("!"),
    prefix.lastIndexOf("?"),
    prefix.lastIndexOf("\n")
  );
  const sameSentencePrefix =
    sentenceBreakIdx >= 0 ? prefix.slice(sentenceBreakIdx + 1) : prefix;

  const localSnippet = `${sameSentencePrefix}${rawText.slice(span.start, span.end)}`;
  return NEGATION_PATTERN.test(localSnippet);
}

/**
 * Checks whether a quote's surrounding sentence applies a soft/hedged modifier
 * (e.g. "launch before Jan 20" followed immediately by "if possible").
 */
function getSentenceWindow(
  rawText: string,
  span: { start: number; end: number }
): string {
  const before = rawText.slice(0, span.start);
  const after = rawText.slice(span.end);

  const startBreak = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf("\n")
  );
  const sentenceStart = startBreak >= 0 ? startBreak + 1 : 0;

  const afterBreaks = [
    after.indexOf("."),
    after.indexOf("!"),
    after.indexOf("?"),
    after.indexOf("\n"),
  ].filter((idx) => idx >= 0);
  const sentenceEnd =
    afterBreaks.length > 0
      ? span.end + Math.min(...afterBreaks)
      : rawText.length;

  return rawText.slice(sentenceStart, sentenceEnd);
}

export interface RepairIssue {
  claimId: string;
  code: "UNVERIFIED_QUOTE" | "ENTITY_DRIFT";
  detail: string;
}

export interface Stage2VerificationOutput {
  verifiedClaims: VerifiedClaim[];
  repairIssues: RepairIssue[];
  stats: {
    totalProposedClaims: number;
    verifiedConfirmedCount: number;
    confirmedOutOfScopeCount: number;
    unclearCount: number;
    downgradedCount: number;
    reclassifiedNegationCount: number;
    entityDriftBlockedCount: number;
    unverifiedQuoteBlockedCount: number;
  };
}

/**
 * Stage 2: Deterministic Citation, Negation & Summary-Drift Verification Gate.
 * Treats every LLM proposal as UNTRUSTED and enforces ground truth purely in TypeScript.
 */
export function runStage2VerificationGate(
  rawText: string,
  proposal: RawModelExtraction,
  stage0: Stage0ScanResult
): Stage2VerificationOutput {
  const verifiedClaims: VerifiedClaim[] = [];
  const repairIssues: RepairIssue[] = [];

  let downgradedCount = 0;
  let reclassifiedNegationCount = 0;
  let entityDriftBlockedCount = 0;
  let unverifiedQuoteBlockedCount = 0;

  const seenFingerprints = new Set<string>();

  for (let i = 0; i < proposal.claims.length; i++) {
    const raw: RawModelClaim = proposal.claims[i];
    const id = raw.id || `claim-${i + 1}`;

    // Guard against prompt-injection statements trying to sneak into claims
    if (
      PROMPT_INJECTION_CLAIM_REGEX.test(raw.sourceQuote) ||
      PROMPT_INJECTION_CLAIM_REGEX.test(raw.statement) ||
      PROMPT_INJECTION_CLAIM_REGEX.test(raw.title)
    ) {
      unverifiedQuoteBlockedCount++;
      continue;
    }

    // 1. Substring Citation Check
    const located = locateQuoteSpan(rawText, raw.sourceQuote);

    // Deduplicate identical pillar + quote claims
    const fingerprint = `${raw.pillar}::${(located?.matchedText ?? raw.sourceQuote)
      .toLowerCase()
      .trim()}`;
    if (seenFingerprints.has(fingerprint)) continue;
    seenFingerprints.add(fingerprint);

    let finalStatus: "confirmed" | "confirmed_out_of_scope" | "unclear" =
      raw.proposedStatus;
    let verificationBadge: VerificationBadge = located
      ? located.matchType === "exact"
        ? "exact_substring"
        : "normalized_substring"
      : "downgraded_unverified_quote";
    let verificationNote = located
      ? located.matchType === "exact"
        ? "Exact verbatim quote verified in client text"
        : "Quote verified via whitespace/punctuation-normalized match"
      : "Quote not found verbatim in client request";
    let wasDowngraded = false;
    let wasReclassifiedOutOfScope = false;
    let ambiguityReason = raw.ambiguityReason || "";
    let isDeliverable = Boolean(raw.isDeliverable);
    const driftedEntities = detectEntityDrift(rawText, raw.title, raw.statement);

    // FAIL 1: Unverified Quote -> NEVER allowed as Confirmed or Confirmed Out-of-Scope
    if (!located) {
      unverifiedQuoteBlockedCount++;
      repairIssues.push({
        claimId: id,
        code: "UNVERIFIED_QUOTE",
        detail: `Quote "${raw.sourceQuote}" does not appear verbatim in the client request.`,
      });

      if (finalStatus !== "unclear") {
        finalStatus = "unclear";
        wasDowngraded = true;
        downgradedCount++;
        isDeliverable = false;
        verificationBadge = "downgraded_unverified_quote";
        verificationNote =
          "Downgraded by Stage 2 Gate: source quote could not be matched verbatim in original text.";
        ambiguityReason =
          ambiguityReason ||
          "Model quote did not match the client's exact wording — marked Unclear until verified.";
      } else {
        verificationBadge = "downgraded_unverified_quote";
        verificationNote =
          "Unmatched quote flagged by Stage 2 Gate (kept as Unclear).";
      }
    }

    // CHECK 2: Explicit Negation -> Reclassify positive Confirmed to Confirmed Out-of-Scope
    if (located) {
      const hasNegation = hasExplicitNegationContext(
        rawText,
        located.matchedText,
        { start: located.start, end: located.end }
      );

      if (hasNegation && finalStatus === "confirmed") {
        finalStatus = "confirmed_out_of_scope";
        isDeliverable = false;
        wasReclassifiedOutOfScope = true;
        reclassifiedNegationCount++;
        verificationBadge = "reclassified_out_of_scope";
        verificationNote =
          "Reclassified by Stage 2 Gate: explicit client negation detected — locked as Confirmed Out-of-Scope.";
      } else if (finalStatus === "confirmed_out_of_scope") {
        isDeliverable = false;
        verificationBadge = "reclassified_out_of_scope";
        verificationNote =
          "Verified exclusion quote — excluded from deliverables & follow-up questions.";
      }
    }

    // CHECK 3: Soft / Tentative Timeline or Approximate / Missing-Currency Budget -> Auto-Downgrade
    if (located && finalStatus === "confirmed") {
      const sentenceWindow = getSentenceWindow(rawText, {
        start: located.start,
        end: located.end,
      });

      if (raw.pillar === "timeline" && SOFT_TIMELINE_REGEX.test(sentenceWindow)) {
        finalStatus = "unclear";
        isDeliverable = false;
        wasDowngraded = true;
        downgradedCount++;
        verificationBadge = "downgraded_soft_modifier";
        verificationNote =
          "Downgraded by Stage 2 Gate: soft/tentative timeline wording detected in client sentence.";
        ambiguityReason =
          ambiguityReason ||
          `Tentative or unbounded timeline phrasing in "${sentenceWindow.trim()}" — needs a confirmed target date.`;
      }

      if (raw.pillar === "budget_constraints") {
        const hasApprox =
          SOFT_BUDGET_REGEX.test(located.matchedText) ||
          SOFT_BUDGET_REGEX.test(sentenceWindow);
        const mentionsNumber = /\d/.test(located.matchedText);
        const hasCurrency =
          CURRENCY_REGEX.test(located.matchedText) ||
          CURRENCY_REGEX.test(sentenceWindow);

        if (mentionsNumber && !hasCurrency) {
          finalStatus = "unclear";
          isDeliverable = false;
          wasDowngraded = true;
          downgradedCount++;
          verificationBadge = "downgraded_missing_currency";
          verificationNote =
            "Downgraded by Stage 2 Gate: numeric budget omits currency.";
          ambiguityReason =
            ambiguityReason ||
            `Budget quote "${located.matchedText}" omits currency and/or hard ceiling.`;
        } else if (hasApprox) {
          finalStatus = "unclear";
          isDeliverable = false;
          wasDowngraded = true;
          downgradedCount++;
          verificationBadge = "downgraded_soft_modifier";
          verificationNote =
            "Downgraded by Stage 2 Gate: approximate/hedged budget wording detected.";
          ambiguityReason =
            ambiguityReason ||
            `Budget phrasing in "${located.matchedText}" is approximate rather than a locked cap.`;
        }
      }

      // Check if quote itself is strictly a Stage 0 vague term (e.g. "modern", "simple", "ASAP")
      const isPureVagueQuote = stage0.vagueTerms.some(
        (v) =>
          v.matchedText.toLowerCase() === located.matchedText.toLowerCase().trim()
      );
      if (isPureVagueQuote && finalStatus === "confirmed") {
        finalStatus = "unclear";
        isDeliverable = false;
        wasDowngraded = true;
        downgradedCount++;
        verificationBadge = "downgraded_soft_modifier";
        verificationNote =
          "Downgraded by Stage 2 Gate: quote consists only of a subjective/vague lexicon term.";
        ambiguityReason =
          ambiguityReason ||
          `"${located.matchedText}" is subjective and cannot be treated as a confirmed requirement.`;
      }
    }

    // CHECK 4: Entity & Summary-Drift Guard (blocks invented Stripe/React/page-counts/timelines)
    if (driftedEntities.length > 0) {
      entityDriftBlockedCount++;
      repairIssues.push({
        claimId: id,
        code: "ENTITY_DRIFT",
        detail: `Claim mentions unquoted tool/assumption (${driftedEntities.join(
          ", "
        )}) not present in the client's text.`,
      });

      if (finalStatus === "confirmed") {
        finalStatus = "unclear";
        isDeliverable = false;
        wasDowngraded = true;
        downgradedCount++;
        verificationBadge = "downgraded_entity_drift";
        verificationNote = `Downgraded by Stage 2 Gate: blocked unquoted entity/assumption (${driftedEntities.join(
          ", "
        )}).`;
        ambiguityReason =
          ambiguityReason ||
          `Summary introduced unquoted detail (${driftedEntities.join(
            ", "
          )}) not stated by the client.`;
      } else {
        verificationNote = `${verificationNote} (Unquoted term flagged: ${driftedEntities.join(
          ", "
        )})`;
      }
    }

    // Never mark Confirmed Out-of-Scope or Unclear as positive deliverables
    if (finalStatus !== "confirmed") {
      isDeliverable = false;
    }

    verifiedClaims.push({
      id,
      pillar: raw.pillar,
      status: finalStatus,
      originalProposedStatus: raw.proposedStatus,
      title: raw.title.trim(),
      statement: raw.statement.trim(),
      sourceQuote: located ? located.matchedText : raw.sourceQuote.trim(),
      matchedText: located ? located.matchedText : null,
      span: located ? { start: located.start, end: located.end } : null,
      ambiguityReason: ambiguityReason.trim(),
      isDeliverable,
      verificationBadge,
      verificationNote,
      wasDowngraded,
      wasReclassifiedOutOfScope,
      driftedEntities,
    });
  }

  const verifiedConfirmedCount = verifiedClaims.filter(
    (c) => c.status === "confirmed"
  ).length;
  const confirmedOutOfScopeCount = verifiedClaims.filter(
    (c) => c.status === "confirmed_out_of_scope"
  ).length;
  const unclearCount = verifiedClaims.filter(
    (c) => c.status === "unclear"
  ).length;

  return {
    verifiedClaims,
    repairIssues,
    stats: {
      totalProposedClaims: proposal.claims.length,
      verifiedConfirmedCount,
      confirmedOutOfScopeCount,
      unclearCount,
      downgradedCount,
      reclassifiedNegationCount,
      entityDriftBlockedCount,
      unverifiedQuoteBlockedCount,
    },
  };
}
