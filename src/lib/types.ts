import { z } from "zod";

export const MAX_INPUT_CHARS = 5000;
export const MIN_INPUT_CHARS = 3;

export const PILLAR_KEYS = [
  "deliverables",
  "features",
  "content_assets",
  "timeline",
  "budget_constraints",
  "roles_ownership",
  "definition_of_done",
] as const;

export type PillarKey = (typeof PILLAR_KEYS)[number];

export interface PillarMeta {
  key: PillarKey;
  index: number;
  label: string;
  shortLabel: string;
  briefFieldLabel: string;
  description: string;
  defaultMissingPrompt: string;
  defaultQuestionPriority: QuestionPriority;
  defaultQuestion: string;
}

export const PILLAR_METADATA: Record<PillarKey, PillarMeta> = {
  deliverables: {
    key: "deliverables",
    index: 1,
    label: "Core Deliverables",
    shortLabel: "Deliverables",
    briefFieldLabel: "Project Deliverable",
    description: "Exact outputs, pages, platforms, or tangible artifacts to build",
    defaultMissingPrompt: "Exact deliverables, pages, or target platforms not stated",
    defaultQuestionPriority: "P0",
    defaultQuestion:
      "What exact deliverables, pages, or platforms (web, iOS, Android) should be included in this project?",
  },
  features: {
    key: "features",
    index: 2,
    label: "Functional Features",
    shortLabel: "Features & Pages",
    briefFieldLabel: "Pages & Key Features",
    description: "User flows, forms, authentication, payments, CMS, or integrations",
    defaultMissingPrompt: "Sitemap, forms, user flows, CMS, or integrations not specified",
    defaultQuestionPriority: "P0",
    defaultQuestion:
      "Which specific pages and core actions (e.g., contact form, booking, login, online store) does this need?",
  },
  content_assets: {
    key: "content_assets",
    index: 3,
    label: "Content & Assets",
    shortLabel: "Content Ownership",
    briefFieldLabel: "Content & Assets Owner",
    description: "Who supplies written copy, product photos, logo, and brand assets",
    defaultMissingPrompt: "Unclear who provides copy, photos, logo, or brand assets",
    defaultQuestionPriority: "P1",
    defaultQuestion:
      "Will you provide the text copy, logo, and photos, or should content creation and sourcing be included?",
  },
  timeline: {
    key: "timeline",
    index: 4,
    label: "Timeline & Milestones",
    shortLabel: "Timeline",
    briefFieldLabel: "Target Deadline & Milestones",
    description: "Concrete target launch date or milestone schedule vs. soft urgency",
    defaultMissingPrompt: "No concrete launch date or milestone schedule stated",
    defaultQuestionPriority: "P0",
    defaultQuestion:
      "What concrete target launch date or key milestones are you aiming for?",
  },
  budget_constraints: {
    key: "budget_constraints",
    index: 5,
    label: "Budget & Constraints",
    shortLabel: "Budget & Constraints",
    briefFieldLabel: "Budget & Technical Constraints",
    description: "Budget cap with currency, tech stack, or compliance constraints",
    defaultMissingPrompt: "Budget ceiling (with currency) and technical constraints not stated",
    defaultQuestionPriority: "P0",
    defaultQuestion:
      "What is your target budget range (including currency), and are there any technical or platform constraints?",
  },
  roles_ownership: {
    key: "roles_ownership",
    index: 6,
    label: "Roles & Ownership",
    shortLabel: "Roles & Ownership",
    briefFieldLabel: "Roles, Accounts & Ownership",
    description: "Client vs. builder duties, hosting/store accounts, and decision maker",
    defaultMissingPrompt: "Who owns hosting/store accounts, reviews drafts, and signs off is unstated",
    defaultQuestionPriority: "P2",
    defaultQuestion:
      "Who will own the domain, hosting, or app-store accounts, and who will be the main point of contact for approvals?",
  },
  definition_of_done: {
    key: "definition_of_done",
    index: 7,
    label: "Definition of Done & Revisions",
    shortLabel: "Definition of Done",
    briefFieldLabel: "Definition of Done & Revisions",
    description: "Acceptance criteria, launch handoff expectations, and revision limits",
    defaultMissingPrompt: "Approval criteria, launch handoff, and revision rounds not specified",
    defaultQuestionPriority: "P2",
    defaultQuestion:
      "What marks the project complete for final sign-off, and how many rounds of revisions do you expect?",
  },
};

export type ClaimStatus =
  | "confirmed"
  | "confirmed_out_of_scope"
  | "unclear"
  | "missing";

export type QuestionPriority = "P0" | "P1" | "P2";

export type VagueTermCategory =
  | "subjective_style"
  | "soft_timeline"
  | "approximate_budget"
  | "hedged_scope"
  | "open_ended";

export interface VagueTermHit {
  id: string;
  term: string;
  matchedText: string;
  start: number;
  end: number;
  category: VagueTermCategory;
  reason: string;
  suggestedQuestion: string;
}

export interface PatternCue {
  kind: "date_cue" | "budget_cue" | "currency_cue" | "negation_cue" | "injection_cue";
  matchedText: string;
  start: number;
  end: number;
  hasCurrency?: boolean;
  isApproximate?: boolean;
}

export interface Stage0ScanResult {
  charCount: number;
  wordCount: number;
  vagueTerms: VagueTermHit[];
  cues: PatternCue[];
  hasPromptInjectionSignal: boolean;
  durationMs: number;
}

/**
 * Zod schema for Stage 1 Gemini structured JSON proposal (treated as UNTRUSTED until Stage 2 verifies).
 */
export const RawModelClaimSchema = z.object({
  id: z.string().min(1),
  pillar: z.enum(PILLAR_KEYS),
  proposedStatus: z.enum(["confirmed", "confirmed_out_of_scope", "unclear"]),
  title: z.string().min(1).max(160),
  statement: z.string().min(1).max(500),
  sourceQuote: z.string().min(1).max(400),
  ambiguityReason: z.string().max(300).optional().default(""),
  isDeliverable: z.boolean().optional().default(false),
});

export const RawModelQuestionSchema = z.object({
  id: z.string().min(1),
  priority: z.enum(["P0", "P1", "P2"]),
  pillar: z.enum(PILLAR_KEYS).optional().default("features"),
  question: z.string().min(5).max(320),
  whyItMatters: z.string().max(240).optional().default(""),
  relatedQuote: z.string().max(200).optional().default(""),
});

export const RawModelExtractionSchema = z.object({
  projectSummaryTitle: z.string().max(120).optional().default("Client Project Request"),
  claims: z.array(RawModelClaimSchema).default([]),
  questions: z.array(RawModelQuestionSchema).default([]),
});

export type RawModelClaim = z.infer<typeof RawModelClaimSchema>;
export type RawModelQuestion = z.infer<typeof RawModelQuestionSchema>;
export type RawModelExtraction = z.infer<typeof RawModelExtractionSchema>;

export type VerificationBadge =
  | "exact_substring"
  | "normalized_substring"
  | "reclassified_out_of_scope"
  | "downgraded_unverified_quote"
  | "downgraded_soft_modifier"
  | "downgraded_missing_currency"
  | "downgraded_entity_drift"
  | "stage0_lexicon";

export interface VerifiedClaim {
  id: string;
  pillar: PillarKey;
  status: Exclude<ClaimStatus, "missing">;
  originalProposedStatus: "confirmed" | "confirmed_out_of_scope" | "unclear";
  title: string;
  statement: string;
  sourceQuote: string;
  matchedText: string | null;
  span: { start: number; end: number } | null;
  ambiguityReason: string;
  isDeliverable: boolean;
  verificationBadge: VerificationBadge;
  verificationNote: string;
  wasDowngraded: boolean;
  wasReclassifiedOutOfScope: boolean;
  driftedEntities: string[];
}

export interface PillarAudit {
  pillar: PillarKey;
  label: string;
  shortLabel: string;
  status: "confirmed" | "unclear" | "missing";
  claims: VerifiedClaim[];
  outOfScopeClaims: VerifiedClaim[];
  missingReason: string | null;
}

export interface HighlightSpan {
  id: string;
  start: number;
  end: number;
  text: string;
  kind: "confirmed" | "confirmed_out_of_scope" | "unclear";
  claimIds: string[];
  label: string;
}

export interface EditableBriefField {
  id: string;
  pillar: PillarKey;
  label: string;
  value: string;
  defaultValue: string;
  status: "confirmed" | "to_be_confirmed";
  supportingQuotes: string[];
  caveat?: string;
}

export interface DeliverableChecklistItem {
  id: string;
  text: string;
  sourceQuote: string | null;
  checked: boolean;
  isConfirmed: boolean;
  isCustom?: boolean;
}

export interface ClientQuestionItem {
  id: string;
  priority: QuestionPriority;
  pillar: PillarKey;
  question: string;
  whyItMatters: string;
  relatedQuote?: string;
  included: boolean;
  isCustom?: boolean;
}

export interface VerificationMetrics {
  mode: "gemini_verified" | "stage0_fallback";
  modelUsed: string | null;
  fallbackReason: string | null;
  repairAttempted: boolean;
  schemaRetryAttempted: boolean;
  totalProposedClaims: number;
  verifiedConfirmedCount: number;
  confirmedOutOfScopeCount: number;
  unclearCount: number;
  downgradedCount: number;
  reclassifiedNegationCount: number;
  entityDriftBlockedCount: number;
  unverifiedQuoteBlockedCount: number;
  suppressedOutOfScopeQuestions: number;
  vagueTermsFlagged: number;
  promptInjectionDetected: boolean;
  pipelineLatencyMs: number;
}

export interface AnalysisResult {
  id: string;
  analyzedAt: string;
  rawText: string;
  projectTitle: string;
  readinessScore: number; // Deterministic Math.round((confirmedPillars / 7) * 100)
  pillarCounts: {
    confirmed: number;
    unclear: number;
    missing: number;
    total: 7;
  };
  stage0: Stage0ScanResult;
  pillars: PillarAudit[];
  claims: VerifiedClaim[];
  outOfScope: VerifiedClaim[];
  styleFlags: VagueTermHit[];
  highlights: HighlightSpan[];
  briefFields: EditableBriefField[];
  checklist: DeliverableChecklistItem[];
  questions: ClientQuestionItem[];
  metrics: VerificationMetrics;
}

export const AnalyzeRequestSchema = z.object({
  text: z
    .string({ message: "Please paste a client project request." })
    .transform((s) => s.replace(/\r\n/g, "\n"))
    .refine((s) => s.trim().length > 0, {
      message: "Please paste a client message before running an audit.",
    })
    .refine((s) => s.trim().length >= MIN_INPUT_CHARS, {
      message: "Please enter at least a few words from the client's request.",
    })
    .refine((s) => s.length <= MAX_INPUT_CHARS, {
      message: `Request exceeds the ${MAX_INPUT_CHARS.toLocaleString()}-character limit. Trim signatures or quoted threads and try again.`,
    }),
});
