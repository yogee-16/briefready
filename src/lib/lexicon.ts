import type { VagueTermCategory } from "./types";

export interface VagueLexiconEntry {
  term: string;
  category: VagueTermCategory;
  reason: string;
  suggestedQuestion: string;
}

/**
 * Curated 68-term Ambiguity Lexicon (Stage 0 Deterministic Pre-Scanner).
 * Flags subjective, unbounded, hedged, or soft-constraint wording at 0 ms
 * before the LLM ever runs — and powers the offline Stage 0 fallback.
 */
export const AMBIGUITY_LEXICON: VagueLexiconEntry[] = [
  // 1. Subjective Style & Quality Terms (24)
  {
    term: "modern",
    category: "subjective_style",
    reason: "No concrete design references, brand guidelines, or layout criteria.",
    suggestedQuestion:
      'Could you share 1–2 example websites or apps that capture what "modern" looks like to you?',
  },
  {
    term: "clean",
    category: "subjective_style",
    reason: "Subjective visual taste without specific layout or component specs.",
    suggestedQuestion:
      'What visual references or brand guidelines define a "clean" look for your brand?',
  },
  {
    term: "simple",
    category: "subjective_style",
    reason: "Does not define page count, feature limits, or user flows.",
    suggestedQuestion:
      'To keep it "simple", which exact pages and actions are must-haves vs. nice-to-haves?',
  },
  {
    term: "minimal",
    category: "subjective_style",
    reason: "Subjective aesthetic term without concrete content or layout boundaries.",
    suggestedQuestion:
      'Could you share 1–2 examples of the "minimal" layout style you have in mind?',
  },
  {
    term: "minimalist",
    category: "subjective_style",
    reason: "Subjective visual label without concrete design references.",
    suggestedQuestion:
      'Do you have example links or brand references showing the "minimalist" style you want?',
  },
  {
    term: "sleek",
    category: "subjective_style",
    reason: "Subjective visual descriptor without measurable design criteria.",
    suggestedQuestion:
      'Could you share 1–2 reference links that show the "sleek" feel you want?',
  },
  {
    term: "professional",
    category: "subjective_style",
    reason: "Broad impression without brand tone, visual references, or functional criteria.",
    suggestedQuestion:
      'Are there existing brand guidelines or competitor examples that represent the "professional" look you want?',
  },
  {
    term: "premium",
    category: "subjective_style",
    reason: "Can imply custom illustrations, animations, or photography not scoped.",
    suggestedQuestion:
      'What specifically makes the experience feel "premium" to you (e.g., custom visuals, animations, typography)?',
  },
  {
    term: "attractive",
    category: "subjective_style",
    reason: "Subjective visual expectation with no objective acceptance criteria.",
    suggestedQuestion:
      "Do you have 1–2 example sites whose visual style you want us to align with?",
  },
  {
    term: "nice",
    category: "subjective_style",
    reason: "Non-specific quality descriptor.",
    suggestedQuestion:
      "Could you share 1–2 reference examples or specific expectations for the look and feel?",
  },
  {
    term: "cool",
    category: "subjective_style",
    reason: "Subjective aesthetic term with no actionable scope.",
    suggestedQuestion:
      "Could you share 1–2 examples of designs or interactions you really like?",
  },
  {
    term: "fresh",
    category: "subjective_style",
    reason: "Subjective styling label with no concrete redesign criteria.",
    suggestedQuestion:
      "What feels outdated today, and do you have 1–2 visual references for the new direction?",
  },
  {
    term: "classy",
    category: "subjective_style",
    reason: "Subjective aesthetic label without brand palette or typography specs.",
    suggestedQuestion:
      "Do you have brand colors, fonts, or reference sites that capture the tone you want?",
  },
  {
    term: "aesthetic",
    category: "subjective_style",
    reason: "Subjective visual goal without reference links.",
    suggestedQuestion:
      "Could you share 1–2 reference links or a moodboard showing your preferred aesthetic?",
  },
  {
    term: "stylish",
    category: "subjective_style",
    reason: "Subjective style term with no measurable design spec.",
    suggestedQuestion:
      "Could you share 1–2 example links that match the visual style you want?",
  },
  {
    term: "smooth",
    category: "subjective_style",
    reason: "Could mean basic page speed or complex custom motion/transitions.",
    suggestedQuestion:
      'Does "smooth" mean fast loading and clean navigation, or do you expect custom animations?',
  },
  {
    term: "user-friendly",
    category: "subjective_style",
    reason: "Unbounded usability phrase without defined user journeys or accessibility targets.",
    suggestedQuestion:
      "Who is the primary end user, and what is the #1 task they must complete effortlessly?",
  },
  {
    term: "user friendly",
    category: "subjective_style",
    reason: "Unbounded usability phrase without defined user journeys.",
    suggestedQuestion:
      "Who is the primary end user, and what is the #1 task they must complete effortlessly?",
  },
  {
    term: "easy-to-use",
    category: "subjective_style",
    reason: "Does not specify key user flows, device targets, or admin simplicity.",
    suggestedQuestion:
      "Which specific user tasks need to be simplest (e.g., mobile browsing, checkout, or admin editing)?",
  },
  {
    term: "easy to use",
    category: "subjective_style",
    reason: "Does not specify key user flows or target devices.",
    suggestedQuestion:
      "Which specific user tasks need to be simplest (e.g., mobile browsing, checkout, or admin editing)?",
  },
  {
    term: "intuitive",
    category: "subjective_style",
    reason: "Subjective UX term without concrete user flows.",
    suggestedQuestion:
      "What are the 2–3 core user journeys that need to feel completely effortless?",
  },
  {
    term: "fast",
    category: "subjective_style",
    reason: "Ambiguous: could refer to delivery speed or site performance targets.",
    suggestedQuestion:
      'By "fast", do you mean a quick delivery deadline, specific page-load speed targets, or both?',
  },
  {
    term: "high-quality",
    category: "subjective_style",
    reason: "No concrete QA, browser/device matrix, or acceptance criteria.",
    suggestedQuestion:
      "What acceptance criteria (e.g., mobile breakpoints, browsers, performance) define final sign-off?",
  },
  {
    term: "high quality",
    category: "subjective_style",
    reason: "No concrete QA or acceptance criteria.",
    suggestedQuestion:
      "What acceptance criteria (e.g., mobile breakpoints, browsers, performance) define final sign-off?",
  },

  // 2. Soft & Unbounded Timeline Terms (15)
  {
    term: "asap",
    category: "soft_timeline",
    reason: "Urgency word with no hard calendar date or milestone schedule.",
    suggestedQuestion:
      'What specific target launch date does "ASAP" mean for you, and is it a hard deadline?',
  },
  {
    term: "quickly",
    category: "soft_timeline",
    reason: "Could mean 3 days or 4 weeks; no concrete target launch date.",
    suggestedQuestion:
      'What exact target launch date does "quickly" mean for you?',
  },
  {
    term: "soon",
    category: "soft_timeline",
    reason: "No specific calendar date or milestone window.",
    suggestedQuestion:
      'What concrete launch date are you aiming for when you say "soon"?',
  },
  {
    term: "urgently",
    category: "soft_timeline",
    reason: "Signals rush without defining an explicit launch date or cutover deadline.",
    suggestedQuestion:
      "What is the exact hard deadline driving the urgency, and what must be live by that date?",
  },
  {
    term: "urgent",
    category: "soft_timeline",
    reason: "Signals rush without specifying an exact target date.",
    suggestedQuestion:
      "What is the exact calendar deadline driving this urgency?",
  },
  {
    term: "as soon as possible",
    category: "soft_timeline",
    reason: "No concrete target date or milestone breakdown.",
    suggestedQuestion:
      'What specific calendar date does "as soon as possible" translate to for your launch?',
  },
  {
    term: "shortly",
    category: "soft_timeline",
    reason: "Vague timeframe without a calendar date.",
    suggestedQuestion: "What exact target date are you hoping to launch by?",
  },
  {
    term: "eventually",
    category: "soft_timeline",
    reason: "Unclear whether this belongs in v1 or a future phase.",
    suggestedQuestion:
      'Should items marked "eventually" be deferred out of v1 so we can lock the initial scope?',
  },
  {
    term: "next month",
    category: "soft_timeline",
    reason: "Broad 30-day window without a specific target launch date.",
    suggestedQuestion:
      'Which specific week or date in "next month" do you want to launch?',
  },
  {
    term: "this week",
    category: "soft_timeline",
    reason: "Tight window without an exact day/time or finalized asset handoff date.",
    suggestedQuestion:
      "Which exact day this week do you need delivery, and are all assets ready today?",
  },
  {
    term: "few days",
    category: "soft_timeline",
    reason: "Unbounded short duration without a concrete launch date.",
    suggestedQuestion: "What exact target completion date do you need?",
  },
  {
    term: "couple of weeks",
    category: "soft_timeline",
    reason: "Approximate duration rather than a fixed target date.",
    suggestedQuestion:
      "Is there a fixed launch date you are targeting within that 2-week window?",
  },
  {
    term: "in a hurry",
    category: "soft_timeline",
    reason: "Indicates rush without defining a hard date or minimum viable scope.",
    suggestedQuestion:
      "What is your exact deadline, and which features are mandatory for day one?",
  },
  {
    term: "rush",
    category: "soft_timeline",
    reason: "Implies expedited timeline without a concrete delivery date.",
    suggestedQuestion:
      "What exact date do you need the first version live?",
  },
  {
    term: "fast turnaround",
    category: "soft_timeline",
    reason: "No explicit deadline or review-turnaround agreement.",
    suggestedQuestion:
      "What exact delivery date defines a fast turnaround for you?",
  },

  // 3. Approximate / Unbounded Budget Terms (11)
  {
    term: "affordable",
    category: "approximate_budget",
    reason: "Subjective pricing word with no numeric budget range or currency.",
    suggestedQuestion:
      "What numeric budget range (with currency) are you comfortable with for this project?",
  },
  {
    term: "cheap",
    category: "approximate_budget",
    reason: "No concrete budget cap or currency.",
    suggestedQuestion:
      "What is your target budget cap (with currency) so we can scope the right approach?",
  },
  {
    term: "budget-friendly",
    category: "approximate_budget",
    reason: "Does not specify an actual dollar/rupee ceiling.",
    suggestedQuestion:
      "What specific budget range (and currency) are you aiming to stay within?",
  },
  {
    term: "budget friendly",
    category: "approximate_budget",
    reason: "Does not specify an actual budget ceiling.",
    suggestedQuestion:
      "What specific budget range (and currency) are you aiming to stay within?",
  },
  {
    term: "reasonable",
    category: "approximate_budget",
    reason: "Subjective pricing expectation with no concrete range.",
    suggestedQuestion:
      'What specific budget range (with currency) feels "reasonable" for this scope?',
  },
  {
    term: "low cost",
    category: "approximate_budget",
    reason: "No numeric budget cap or currency specified.",
    suggestedQuestion:
      "What is your maximum budget (including currency) for this phase?",
  },
  {
    term: "tight budget",
    category: "approximate_budget",
    reason: "Signals cost sensitivity without giving a hard ceiling.",
    suggestedQuestion:
      "What is the hard budget cap (with currency) so we can prioritize only essential features?",
  },
  {
    term: "around",
    category: "approximate_budget",
    reason: "Approximate modifier — leaves exact cap or target open to interpretation.",
    suggestedQuestion:
      "Is that number a hard ceiling or a flexible ballpark, and what currency is it in?",
  },
  {
    term: "roughly",
    category: "approximate_budget",
    reason: "Approximate qualifier without exact boundary.",
    suggestedQuestion:
      "Could you confirm the exact figure or hard upper limit?",
  },
  {
    term: "approx",
    category: "approximate_budget",
    reason: "Approximate figure without a confirmed hard boundary.",
    suggestedQuestion:
      "Could you confirm the exact target or hard ceiling?",
  },
  {
    term: "approximately",
    category: "approximate_budget",
    reason: "Approximate figure without a confirmed hard boundary.",
    suggestedQuestion:
      "Could you confirm the exact target or hard ceiling?",
  },

  // 4. Hedged / Tentative Scope Modifiers (11)
  {
    term: "if possible",
    category: "hedged_scope",
    reason: "Turns a requirement or date into a tentative wish rather than a confirmed constraint.",
    suggestedQuestion:
      'For items marked "if possible", are they must-haves for launch or optional stretch goals?',
  },
  {
    term: "maybe",
    category: "hedged_scope",
    reason: "Tentative language — unclear whether in scope or out of scope.",
    suggestedQuestion:
      'Should the "maybe" items be included in this quote or left out for a later phase?',
  },
  {
    term: "perhaps",
    category: "hedged_scope",
    reason: "Tentative wording leaving scope unconfirmed.",
    suggestedQuestion:
      "Should the tentative features be included in v1 or treated as optional add-ons?",
  },
  {
    term: "probably",
    category: "hedged_scope",
    reason: "Unconfirmed assumption rather than a firm requirement.",
    suggestedQuestion:
      'Could you confirm whether the items noted as "probably" are definitely in scope?',
  },
  {
    term: "ideally",
    category: "hedged_scope",
    reason: "Signals preference rather than a locked constraint.",
    suggestedQuestion:
      'Are the constraints marked "ideally" strict requirements or flexible targets?',
  },
  {
    term: "hopefully",
    category: "hedged_scope",
    reason: "Tentative phrasing rather than a committed deadline or scope boundary.",
    suggestedQuestion:
      "Could you confirm whether that target is a firm requirement or flexible?",
  },
  {
    term: "nice to have",
    category: "hedged_scope",
    reason: "Optional feature not yet locked into v1 vs. v2.",
    suggestedQuestion:
      'Should we quote the "nice to have" items separately from the core MVP?',
  },
  {
    term: "might need",
    category: "hedged_scope",
    reason: "Unconfirmed feature that affects quote and timeline.",
    suggestedQuestion:
      'Should we include the features you "might need" in v1 or defer them to phase 2?',
  },
  {
    term: "similar to",
    category: "hedged_scope",
    reason: "Benchmarking against another product without stating which exact features to copy.",
    suggestedQuestion:
      'Which specific 2–3 features from that reference product do you actually need in v1?',
  },
  {
    term: "something like",
    category: "hedged_scope",
    reason: "Open-ended comparison without defining exact functional scope.",
    suggestedQuestion:
      "Which specific parts of that example do you want replicated in this first release?",
  },
  {
    term: "flexible",
    category: "hedged_scope",
    reason: "Indicates openness without establishing a baseline boundary.",
    suggestedQuestion:
      "Even if flexible, what ideal range or boundary should we plan around?",
  },
  {
    term: "only if",
    category: "hedged_scope",
    reason: "Conditional requirement dependent on an unresolved cost, time, or technical constraint.",
    suggestedQuestion:
      'For conditional items marked "only if", should we quote them as a separate optional add-on?',
  },
  {
    term: "if budget allows",
    category: "hedged_scope",
    reason: "Conditional scope item that cannot be locked until budget and estimate align.",
    suggestedQuestion:
      'Should features marked "if budget allows" be quoted separately as Phase 2 add-ons?',
  },
  {
    term: "depending on",
    category: "hedged_scope",
    reason: "Conditional dependency leaving final scope undecided.",
    suggestedQuestion:
      "What criteria will decide the conditional items so we can lock v1 scope?",
  },

  // 5. Open-Ended Catch-All Scope Traps (9)
  {
    term: "etc",
    category: "open_ended",
    reason: "Open-ended ellipsis hides unstated features or deliverables.",
    suggestedQuestion:
      'Could you list the exact items covered by "etc." so nothing is missed or assumed?',
  },
  {
    term: "and more",
    category: "open_ended",
    reason: "Unbounded catch-all phrase that causes scope creep later.",
    suggestedQuestion:
      'What exact features are meant by "and more" for this first version?',
  },
  {
    term: "standard features",
    category: "open_ended",
    reason: '"Standard" means different things to clients and builders.',
    suggestedQuestion:
      'Could you list the exact "standard features" you expect included in v1?',
  },
  {
    term: "basic features",
    category: "open_ended",
    reason: "Undefined feature boundary — requires an explicit list.",
    suggestedQuestion:
      'Which exact features count as the "basic features" needed for launch?',
  },
  {
    term: "all the usual",
    category: "open_ended",
    reason: "Implicit expectations that frequently trigger unbilled rework.",
    suggestedQuestion:
      'Could you spell out what "all the usual" includes for your project?',
  },
  {
    term: "scalable",
    category: "open_ended",
    reason: "Unbounded technical requirement with no expected traffic or user numbers.",
    suggestedQuestion:
      "What expected user or traffic volume should we design for in the next 6–12 months?",
  },
  {
    term: "seo-friendly",
    category: "open_ended",
    reason: "Could mean basic meta tags or full technical SEO & content strategy.",
    suggestedQuestion:
      'Does "SEO-friendly" mean basic meta tags and sitemap, or ongoing SEO/keyword work?',
  },
  {
    term: "seo friendly",
    category: "open_ended",
    reason: "Could mean basic meta tags or full technical SEO & content strategy.",
    suggestedQuestion:
      'Does "SEO-friendly" mean basic meta tags and sitemap, or ongoing SEO/keyword work?',
  },
  {
    term: "some pages",
    category: "open_ended",
    reason: "Undefined page count and page purposes.",
    suggestedQuestion:
      'How many pages do you need in total, and what is each page (e.g., Home, About, Services, Contact)?',
  },
];
