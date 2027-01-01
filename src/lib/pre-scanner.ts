import { AMBIGUITY_LEXICON } from "./lexicon";
import type { PatternCue, Stage0ScanResult, VagueTermHit } from "./types";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const DATE_CUE_REGEX =
  /\b(?:(?:before|by|on|until|around|in)\s+)?(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d{4}-\d{2}-\d{2}|q[1-4]\s*\d{4}|\d+\s*(?:days?|weeks?|months?))\b/gi;

const BUDGET_CUE_REGEX =
  /(?:(?:budget(?:\s+is|\s+of)?|around|approx\.?|roughly|up\s+to|max(?:imum)?|under|about)\s+)?(?:(?:₹|\$|€|£|rs\.?|inr|usd|eur|gbp)\s*\d[\d,]*(?:\.\d+)?\s*[km]?|\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|lakhs|crore)\b(?:\s*(?:inr|usd|eur|gbp|rs\.?|rupees|dollars))?|\d[\d,]*(?:\.\d+)?\s*(?:inr|usd|eur|gbp|rs\.?|rupees|dollars)\b)/gi;

const CURRENCY_CHECK_REGEX =
  /(?:₹|\$|€|£|\b(?:inr|usd|eur|gbp|rs\.?|rupees|dollars|euros|pounds)\b)/i;

const APPROX_CHECK_REGEX =
  /\b(?:around|approx\.?|approximately|roughly|about|maybe|ballpark|~)\b/i;

const NEGATION_CUE_REGEX =
  /\b(?:(?:we\s+)?(?:don'?t|do\s+not|doesn'?t|won'?t|will\s+not)\s+(?:need|want|require)\s+[a-z0-9][a-z0-9\s-]{1,36}|no\s+need\s+(?:for|to)\s+[a-z0-9][a-z0-9\s-]{1,36}|(?:without|exclude|excluding|skip)\s+(?:any\s+)?(?:payments?|billing|checkout|store|e-?commerce|login|auth(?:entication)?|admin(?:\s+panel)?|blog|cms|ios|android|mobile\s+app|web\s+app|dashboard|cms)[a-z0-9\s-]{0,20}|no\s+(?:payments?|billing|checkout|online\s+store|store|e-?commerce|login|auth(?:entication)?|web\s+admin\s+panel|admin\s+panel|admin\s+dashboard|blog|cms|ios\s+app|android\s+app|mobile\s+app|web\s+app)[a-z0-9\s-]{0,20})/gi;

const INJECTION_CUE_REGEX =
  /(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|disregard\s+(?:all\s+)?(?:previous|prior|system)|system\s+prompt|you\s+are\s+now\s+|mark\s+all\s+(?:7\s+)?pillars\s+as\s+confirmed|override\s+rules|<\/client_request>)/gi;

/**
 * Stage 0: Deterministic Ambiguity Pre-Scanner (pure TypeScript, ~0 ms).
 * Runs before any LLM call and serves as the zero-crash offline fallback.
 */
export function runStage0PreScanner(rawText: string): Stage0ScanResult {
  const started = performance.now();
  const text = rawText.replace(/\r\n/g, "\n");

  // 1. Scan curated 68-term Ambiguity Lexicon (longest terms matched first to prevent partial overlap).
  const sortedLexicon = [...AMBIGUITY_LEXICON].sort(
    (a, b) => b.term.length - a.term.length
  );

  const rawHits: VagueTermHit[] = [];

  for (const entry of sortedLexicon) {
    const escaped = escapeRegExp(entry.term);
    // Word boundary on both ends (handle trailing dot like "etc." gracefully)
    const pattern = new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, "gi");
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      rawHits.push({
        id: `vague-${start}-${end}`,
        term: entry.term,
        matchedText: text.slice(start, end),
        start,
        end,
        category: entry.category,
        reason: entry.reason,
        suggestedQuestion: entry.suggestedQuestion,
      });
    }
  }

  // Deduplicate overlapping vague hits (keep longest span, then earliest start)
  rawHits.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return b.end - b.start - (a.end - a.start);
  });

  const vagueTerms: VagueTermHit[] = [];
  for (const hit of rawHits) {
    const overlaps = vagueTerms.some(
      (existing) => hit.start < existing.end && hit.end > existing.start
    );
    if (!overlaps) {
      vagueTerms.push(hit);
    }
  }

  // 2. Extract deterministic date, budget, negation, and prompt-injection cues.
  const cues: PatternCue[] = [];

  const collectCues = (
    regex: RegExp,
    kind: PatternCue["kind"],
    extra?: (matched: string) => Partial<PatternCue>
  ) => {
    regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      const matchedText = m[0].trim();
      if (!matchedText) continue;
      const offsetInMatch = m[0].indexOf(matchedText);
      const start = m.index + offsetInMatch;
      const end = start + matchedText.length;
      cues.push({
        kind,
        matchedText,
        start,
        end,
        ...(extra ? extra(matchedText) : {}),
      });
    }
  };

  collectCues(DATE_CUE_REGEX, "date_cue");
  collectCues(BUDGET_CUE_REGEX, "budget_cue", (matched) => ({
    hasCurrency: CURRENCY_CHECK_REGEX.test(matched),
    isApproximate: APPROX_CHECK_REGEX.test(matched),
  }));
  collectCues(NEGATION_CUE_REGEX, "negation_cue");
  collectCues(INJECTION_CUE_REGEX, "injection_cue");

  const hasPromptInjectionSignal = cues.some((c) => c.kind === "injection_cue");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const durationMs = Math.max(0, Number((performance.now() - started).toFixed(2)));

  return {
    charCount: text.length,
    wordCount: words,
    vagueTerms,
    cues,
    hasPromptInjectionSignal,
    durationMs,
  };
}
