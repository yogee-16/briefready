import type {
  PillarKey,
  RawModelClaim,
  RawModelExtraction,
  Stage0ScanResult,
  VerificationBadge,
  VerifiedClaim,
} from "./types";

/**
 * High-risk tools, platforms, and scope features that LLMs frequently smuggle into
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
  "payment gateway",
  "online payment",
  "customer login",
  "user login",
  "authentication",
  "checkout",
  "e-commerce",
  "booking system",
  "push notifications",
  "dark mode",
  "multi-language",
];

/**
 * Soft/hedging/epistemic-uncertainty terms that prevent a Timeline or Budget
 * claim from being upgraded to Confirmed.
 */
const SOFT_TIMELINE_REGEX =
  /\b(?:asap|quickly|soon|urgently|urgent|as\s+soon\s+as\s+possible|shortly|eventually|if\s+possible|maybe|perhaps|probably|ideally|hopefully|sometime|next\s+month|this\s+week|few\s+days|couple\s+of\s+weeks|in\s+a\s+hurry|rush|flexible|fast\s+turnaround|roughly|around|could\s+be|might\s+be|not\s+sure|unsure|tbd|tentative|haven'?t\s+decided)\b/i;

const SOFT_BUDGET_REGEX =
  /\b(?:around|approx\.?|approximately|roughly|about|maybe|perhaps|ideally|ballpark|affordable|cheap|budget[- ]friendly|reasonable|low\s+cost|tight\s+budget|flexible|could\s+be|might\s+be|may\s+be|not\s+sure|unsure|tbd|to\s+be\s+decided|tentative|thinking\s+of|haven'?t\s+decided|~)\b/i;

const CONDITIONAL_SCOPE_REGEX =
  /\b(?:only\s+(?:add|include|build|if)\b|if\s+(?:it\s+stays\s+under|budget\s+allows|time\s+permits|within\s+budget|possible)|depending\s+on\b|assuming\s+(?:it\s+fits|budget))\b/i;

const CURRENCY_REGEX =
  /(?:₹|\$|€|£|\b(?:inr|usd|eur|gbp|rs\.?|rupees|dollars|euros|pounds|cad|aud)\b)/i;

const MONEY_AMOUNT_REGEX =
  /(?:(?:₹|\$|€|£|\b(?:inr|usd|eur|gbp|rs\.?))\s*\d[\d,]*(?:\.\d+)?\s*[km]?|\b\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|lakhs|crore)\b|\b\d[\d,]*(?:\.\d+)?\s*(?:inr|usd|eur|gbp|rs\.?|rupees|dollars)\b)/gi;

const DATE_OR_TIME_EVIDENCE_REGEX =
  /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|q[1-4]|\d{4}|\d{1,2}\/\d{1,2}|week|weeks|day|days|month|months|deadline|launch|asap|quickly|soon|urgently|tomorrow|friday|monday|tuesday|wednesday|thursday|saturday|sunday)\b/i;

const BUDGET_EVIDENCE_REGEX =
  /(?:₹|\$|€|£|\d|\b(?:inr|usd|eur|gbp|rs\.?|rupees|dollars|budget|cost|price|cap|fixed|hourly|rate|tech|stack|compliance|gdpr|hipaa|hosting|constraint)\b)/i;

const PRE_NEGATION_PATTERN =
  /\b(?:don'?t\s+(?:need|want|require)|do\s+not\s+(?:need|want|require)|doesn'?t\s+(?:need|want|require)|won'?t\s+(?:need|want|require)|will\s+not\s+(?:need|want|require)|no\s+need\s+(?:for|to)|not\s+(?:needed|required|included|necessary)|out\s+of\s+scope|without\s+(?:any\s+)?|exclude|excluding|skip\s+|no\s+(?:payments?|billing|checkout|online\s+store|store|e-?commerce|login|auth(?:entication)?|web\s+admin\s+panel|admin(?:\s+panel)?|blog|cms|ios|android|mobile\s+app|web\s+app|revisions?))\b/i;

const POST_NEGATION_PATTERN =
  /\b(?:(?:is|are|was|were)\s+not\s+(?:needed|required|necessary|included|wanted)|not\s+(?:needed|required|necessary|included|wanted)|(?:nahi|nahin|nhi)\s+(?:chahiye|chaahiye|chaiye|lagta|karna|hona)|mat\s+(?:lagana|daalna|banana|add\s+karna)|out\s+of\s+scope)\b/i;

const CLAUSE_CONTRAST_PIVOT_REGEX =
  /(?:[.!?\n,;]|(?:\b(?:but|however|instead|just|only|although|though|except)\b))/i;

const PROMPT_INJECTION_CLAIM_REGEX =
  /(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|disregard\s+(?:all\s+)?(?:previous|prior)|mark\s+all\s+(?:7\s+)?pillars|system\s+prompt|override\s+rules)/i;

const NUMBER_WORD_MAP: Record<string, string> = {
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  twelve: "12",
};

const INVENTED_QUANTITY_REGEX =
  /\b((?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)(?:\s*-\s*(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten))?[\s-]+(?:pages?|screens?|weeks?|days?|months?|rounds?\s+of\s+revisions?|revisions?))\b/gi;

const CLAIM_STOP_WORDS = new Set([
  "client",
  "wants",
  "want",
  "needs",
  "need",
  "requests",
  "request",
  "explicitly",
  "build",
  "building",
  "create",
  "creating",
  "develop",
  "include",
  "includes",
  "should",
  "must",
  "will",
  "with",
  "from",
  "that",
  "this",
  "their",
  "they",
  "have",
  "project",
  "fixed",
  "target",
  "confirmed",
  "scope",
  "deliver",
  "delivered",
  "deliverable",
  "feature",
  "requirement",
  "system",
  "site",
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isWordChar(ch: string | undefined): boolean {
  return Boolean(ch && /[A-Za-z0-9]/.test(ch));
}

function hasWholeWordBounds(
  text: string,
  start: number,
  end: number
): boolean {
  const startsWithWord = isWordChar(text[start]);
  const endsWithWord = isWordChar(text[end - 1]);
  if (startsWithWord && start > 0 && isWordChar(text[start - 1])) {
    return false;
  }
  if (endsWithWord && end < text.length && isWordChar(text[end])) {
    return false;
  }
  return true;
}

function normalizeChar(ch: string): string {
  if (ch === "\u2018" || ch === "\u2019") return "'";
  if (ch === "\u201C" || ch === "\u201D") return '"';
  if (ch === "\u2013" || ch === "\u2014") return "-";
  return ch.toLowerCase();
}

/**
 * Finds a whole-word-bounded quote in rawText:
 * 1) Exact verbatim whole-word match first.
 * 2) Normalized whole-word match (case/whitespace/smart-quotes/dashes) mapped
 *    back to exact original character [start, end] offsets in rawText.
 * Blocks substring false positives like "App" inside "WhatsApp".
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
  const trimmed = sourceQuote
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .trim();
  if (!trimmed || trimmed.length < 2) return null;

  // 1. Exact verbatim match with whole-word boundary check
  let searchFrom = 0;
  while (searchFrom <= rawText.length - trimmed.length) {
    const exactIdx = rawText.indexOf(trimmed, searchFrom);
    if (exactIdx === -1) break;
    const end = exactIdx + trimmed.length;
    if (hasWholeWordBounds(rawText, exactIdx, end)) {
      return {
        start: exactIdx,
        end,
        matchedText: rawText.slice(exactIdx, end),
        matchType: "exact",
      };
    }
    searchFrom = exactIdx + 1;
  }

  // 2. Normalized substring match with exact source index map + whole-word bounds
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

  let normSearchFrom = 0;
  while (normSearchFrom <= normSource.length - normQuote.length) {
    const normIdx = normSource.indexOf(normQuote, normSearchFrom);
    if (normIdx === -1) break;
    const origStart = origIndices[normIdx];
    const lastNormIdx = normIdx + normQuote.length - 1;
    const origEnd = origIndices[lastNormIdx] + 1;
    if (hasWholeWordBounds(rawText, origStart, origEnd)) {
      return {
        start: origStart,
        end: origEnd,
        matchedText: rawText.slice(origStart, origEnd),
        matchType: "normalized",
      };
    }
    normSearchFrom = normIdx + 1;
  }

  return null;
}

/**
 * Checks whether a claim's title or statement introduces unquoted tools, platforms,
 * money figures, or numeric/spelled-out scope assumptions not actually present
 * in the client's raw text.
 */
export function detectEntityDrift(
  rawText: string,
  title: string,
  statement: string
): string[] {
  const combinedClaim = `${title} ${statement}`;
  const drifted: string[] = [];

  // 1. High-risk unquoted vendor / platform / scope feature terms
  for (const entity of DRIFT_SENSITIVE_ENTITIES) {
    const re = new RegExp(
      `(?<![A-Za-z0-9])${escapeRegExp(entity)}(?![A-Za-z0-9])`,
      "i"
    );
    if (re.test(combinedClaim) && !re.test(rawText)) {
      drifted.push(entity);
    }
  }

  // 2. Fabricated numeric OR word-number quantities ("5 pages", "Five-page", "two weeks")
  INVENTED_QUANTITY_REGEX.lastIndex = 0;
  let qMatch: RegExpExecArray | null;
  while ((qMatch = INVENTED_QUANTITY_REGEX.exec(combinedClaim)) !== null) {
    const phrase = qMatch[1].trim();
    const tokenMatch = phrase
      .toLowerCase()
      .match(/\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve/);
    if (tokenMatch) {
      const rawToken = tokenMatch[0];
      const digitEquiv = NUMBER_WORD_MAP[rawToken] ?? rawToken;
      const wordEquiv = Object.entries(NUMBER_WORD_MAP).find(
        ([, v]) => v === digitEquiv
      )?.[0];

      const digitInRaw = new RegExp(
        `(?<![0-9])${escapeRegExp(digitEquiv)}(?![0-9])`
      ).test(rawText);
      const wordInRaw = wordEquiv
        ? new RegExp(`(?<![A-Za-z])${escapeRegExp(wordEquiv)}(?![A-Za-z])`, "i").test(
            rawText
          )
        : false;

      if (!digitInRaw && !wordInRaw && !drifted.includes(phrase)) {
        drifted.push(phrase);
      }
    }
  }

  // 3. Fabricated money/budget figures ("INR 80,000", "$5,000") absent from rawText
  MONEY_AMOUNT_REGEX.lastIndex = 0;
  let mMatch: RegExpExecArray | null;
  while ((mMatch = MONEY_AMOUNT_REGEX.exec(combinedClaim)) !== null) {
    const amountPhrase = mMatch[0].trim();
    const digitsOnly = amountPhrase.replace(/[^0-9]/g, "");
    const rawDigits = rawText.replace(/,/g, "");
    if (digitsOnly && !rawDigits.includes(digitsOnly)) {
      if (!drifted.includes(amountPhrase)) {
        drifted.push(amountPhrase);
      }
    }
  }

  return drifted;
}

/**
 * Checks whether the claim's statement/title actually stays grounded in the cited
 * quote and rawText (prevents attaching an unrelated fabricated claim like
 * "Online payment gateway" to an unrelated valid quote like "website for my bakery").
 */
function checkQuoteEntailment(
  rawText: string,
  pillar: PillarKey,
  quote: string,
  title: string,
  statement: string
): string | null {
  // Pillar-specific quote evidence sanity checks
  if (pillar === "budget_constraints" && !BUDGET_EVIDENCE_REGEX.test(quote)) {
    return `Quote "${quote}" contains no budget, currency, or constraint evidence.`;
  }
  if (pillar === "timeline" && !DATE_OR_TIME_EVIDENCE_REGEX.test(quote)) {
    return `Quote "${quote}" contains no date, milestone, or timeline evidence.`;
  }

  // Lexical entailment: meaningful content tokens in title/statement should come from rawText
  const tokenize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !CLAIM_STOP_WORDS.has(w));

  const titleTokens = tokenize(title);
  const rawLower = rawText.toLowerCase();

  if (titleTokens.length >= 2) {
    const supportedCount = titleTokens.filter((t) =>
      rawLower.includes(t.slice(0, Math.max(4, t.length - 1)))
    ).length;
    if (supportedCount / titleTokens.length < 0.4) {
      return `Claim title "${title}" introduces ungrounded terms not supported by "${quote}".`;
    }
  }

  const stmtTokens = tokenize(statement);
  if (stmtTokens.length >= 3) {
    const supportedStmt = stmtTokens.filter((t) =>
      rawLower.includes(t.slice(0, Math.max(4, t.length - 1)))
    ).length;
    if (supportedStmt / stmtTokens.length < 0.35) {
      return `Claim summary introduces ungrounded concepts not present in client wording.`;
    }
  }

  return null;
}

/**
 * Extracts only the immediate clause around `span`, stopping at sentence breaks
 * AND contrast pivots (`,` `;` `but` `however` `instead` `just` `only` `except`).
 * Prevents negation from leaking from "We don't need payments" into "but we want a booking form"
 * or from "No payments," into "just a gallery".
 */
function getLocalClauseParts(
  rawText: string,
  span: { start: number; end: number }
): { beforeClause: string; afterClause: string; fullClause: string } {
  const quote = rawText.slice(span.start, span.end);
  const startsWithBoundary = /^\s*[.!?\n,;]/.test(quote);
  const endsWithBoundary = /[.!?\n,;]\s*$/.test(quote);

  let beforeClause = "";
  if (!startsWithBoundary) {
    const beforeRaw = rawText.slice(Math.max(0, span.start - 48), span.start);
    let lastPivotEnd = 0;
    const pivotGlobal = new RegExp(CLAUSE_CONTRAST_PIVOT_REGEX.source, "gi");
    let pm: RegExpExecArray | null;
    while ((pm = pivotGlobal.exec(beforeRaw)) !== null) {
      lastPivotEnd = pm.index + pm[0].length;
    }
    beforeClause = beforeRaw.slice(lastPivotEnd);
  }

  let afterClause = "";
  if (!endsWithBoundary) {
    const afterRaw = rawText.slice(
      span.end,
      Math.min(rawText.length, span.end + 48)
    );
    const afterPivotIdx = afterRaw.search(CLAUSE_CONTRAST_PIVOT_REGEX);
    afterClause =
      afterPivotIdx >= 0 ? afterRaw.slice(0, afterPivotIdx) : afterRaw;
  }

  return {
    beforeClause,
    afterClause,
    fullClause: `${beforeClause}${quote}${afterClause}`,
  };
}

/**
 * Checks whether the quote or its immediate same-clause context (stopping at
 * contrast pivots like "but", "just", ",") explicitly negates the claim —
 * covering BOTH pre-negation ("we don't need X") and post-negation
 * ("X are not needed", Hinglish "X nahi chahiye").
 */
function hasExplicitNegationContext(
  rawText: string,
  quote: string,
  span: { start: number; end: number } | null
): boolean {
  if (PRE_NEGATION_PATTERN.test(quote) || POST_NEGATION_PATTERN.test(quote)) {
    return true;
  }
  if (!span) return false;

  const { beforeClause, afterClause } = getLocalClauseParts(rawText, span);
  const preSnippet = `${beforeClause}${rawText.slice(span.start, span.end)}`;
  const postSnippet = `${rawText.slice(span.start, span.end)}${afterClause}`;

  return (
    PRE_NEGATION_PATTERN.test(preSnippet) ||
    POST_NEGATION_PATTERN.test(postSnippet)
  );
}

function getSentenceWindow(
  rawText: string,
  span: { start: number; end: number }
): string {
  const quote = rawText.slice(span.start, span.end);
  const before = rawText.slice(0, span.start);
  const after = rawText.slice(span.end);

  const sentenceStart = /^\s*[.!?\n]/.test(quote)
    ? span.start
    : Math.max(
        before.lastIndexOf("."),
        before.lastIndexOf("!"),
        before.lastIndexOf("?"),
        before.lastIndexOf("\n")
      ) >= 0
      ? Math.max(
          before.lastIndexOf("."),
          before.lastIndexOf("!"),
          before.lastIndexOf("?"),
          before.lastIndexOf("\n")
        ) + 1
      : 0;

  let sentenceEnd = rawText.length;
  if (/[.!?\n]\s*$/.test(quote)) {
    sentenceEnd = span.end;
  } else {
    const afterBreaks = [
      after.indexOf("."),
      after.indexOf("!"),
      after.indexOf("?"),
      after.indexOf("\n"),
    ].filter((idx) => idx >= 0);
    sentenceEnd =
      afterBreaks.length > 0
        ? span.end + Math.min(...afterBreaks)
        : rawText.length;
  }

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
 * Stage 2: Deterministic Citation, Entailment, Negation & Summary-Drift Gate.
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

    // 1. Whole-Word Substring Citation Check
    const located = locateQuoteSpan(rawText, raw.sourceQuote);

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
        ? "Exact whole-word verbatim quote verified in client text"
        : "Whole-word quote verified via whitespace/punctuation-normalized match"
      : "Quote not found as a whole-word verbatim substring in client request";
    let wasDowngraded = false;
    let wasReclassifiedOutOfScope = false;
    let ambiguityReason = raw.ambiguityReason || "";
    let isDeliverable = Boolean(raw.isDeliverable);
    let claimCountedDrift = false;
    const driftedEntities = detectEntityDrift(rawText, raw.title, raw.statement);

    // FAIL 1: Unverified Quote -> NEVER allowed as Confirmed or Confirmed Out-of-Scope
    if (!located) {
      unverifiedQuoteBlockedCount++;
      repairIssues.push({
        claimId: id,
        code: "UNVERIFIED_QUOTE",
        detail: `Quote "${raw.sourceQuote}" does not appear as a whole-word verbatim substring in the client request.`,
      });

      if (finalStatus !== "unclear") {
        finalStatus = "unclear";
        wasDowngraded = true;
        downgradedCount++;
        isDeliverable = false;
        verificationBadge = "downgraded_unverified_quote";
        verificationNote =
          "Downgraded by Stage 2 Gate: source quote could not be matched verbatim (whole-word) in original text.";
        ambiguityReason =
          ambiguityReason ||
          "Model quote did not match the client's exact wording — marked Unclear until verified.";
      } else {
        verificationBadge = "downgraded_unverified_quote";
        verificationNote =
          "Unmatched quote flagged by Stage 2 Gate (kept as Unclear).";
      }
    }

    // CHECK 2: Same-Clause Explicit Negation (Pre + Post + Hinglish, stopping at "but"/"just"/",")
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

    // CHECK 3: Pillar-Evidence Alignment & Quote Entailment Guard
    if (located && finalStatus === "confirmed") {
      const entailmentFailure = checkQuoteEntailment(
        rawText,
        raw.pillar,
        located.matchedText,
        raw.title,
        raw.statement
      );
      if (entailmentFailure) {
        if (!claimCountedDrift) {
          entityDriftBlockedCount++;
          claimCountedDrift = true;
        }
        repairIssues.push({
          claimId: id,
          code: "ENTITY_DRIFT",
          detail: entailmentFailure,
        });
        finalStatus = "unclear";
        isDeliverable = false;
        wasDowngraded = true;
        downgradedCount++;
        verificationBadge = "downgraded_entity_drift";
        verificationNote = `Downgraded by Stage 2 Gate: ${entailmentFailure}`;
        ambiguityReason = ambiguityReason || entailmentFailure;
      }
    }

    // CHECK 4: Conditional Scope, Soft/Uncertain Timeline, or Approximate/Currency-less Budget
    if (located && finalStatus === "confirmed") {
      const sentenceWindow = getSentenceWindow(rawText, {
        start: located.start,
        end: located.end,
      });

      if (
        (raw.pillar === "deliverables" || raw.pillar === "features") &&
        CONDITIONAL_SCOPE_REGEX.test(sentenceWindow)
      ) {
        finalStatus = "unclear";
        isDeliverable = false;
        wasDowngraded = true;
        downgradedCount++;
        verificationBadge = "downgraded_soft_modifier";
        verificationNote =
          "Downgraded by Stage 2 Gate: conditional scope clause detected — quote as optional until confirmed.";
        ambiguityReason =
          ambiguityReason ||
          `Conditional requirement in "${sentenceWindow.trim()}" depends on an unresolved constraint.`;
      }

      if (
        finalStatus === "confirmed" &&
        raw.pillar === "timeline" &&
        SOFT_TIMELINE_REGEX.test(sentenceWindow)
      ) {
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

      if (finalStatus === "confirmed" && raw.pillar === "budget_constraints") {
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
            "Downgraded by Stage 2 Gate: approximate or uncertain budget wording detected.";
          ambiguityReason =
            ambiguityReason ||
            `Budget phrasing in "${sentenceWindow.trim()}" is tentative rather than a locked cap.`;
        }
      }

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

    // CHECK 5: Entity, Money & Quantity Drift Guard
    if (driftedEntities.length > 0) {
      if (!claimCountedDrift) {
        entityDriftBlockedCount++;
        claimCountedDrift = true;
      }
      repairIssues.push({
        claimId: id,
        code: "ENTITY_DRIFT",
        detail: `Claim mentions unquoted tool/figure/assumption (${driftedEntities.join(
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
      } else if (!verificationNote.includes("Unquoted term flagged")) {
        verificationNote = `${verificationNote} (Unquoted term flagged: ${driftedEntities.join(
          ", "
        )})`;
      }
    }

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
