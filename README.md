# BriefReady — Evidence-Grounded Project Brief Reviewer & Scope Linter

**Author:** Yogendra Prasad N

BriefReady turns one messy pasted client message (WhatsApp, DM, or email) into a **citation-verified project brief**, **confirmed-only deliverables checklist**, and **prioritized client follow-up questions** — **without ever silently inventing assumptions as facts.**

Every Confirmed claim must pass a deterministic TypeScript substring, negation, and entity-drift verification gate before entering the brief. Unresolved fields stay explicitly locked as `To be confirmed`.

---

## Quick Start (Clone & Run in Under 2 Minutes)

### Prerequisites
- **Node.js** `20+` (tested on Node `26.13.1`) and **npm** `10+`
- Optional: A free **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Clone and install dependencies
```bash
git clone https://github.com/yogee-16/briefready.git
cd briefready
npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env.local
```

Open `.env.local` and add your Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

| Variable | Required? | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional (Recommended) | *(empty)* | Enables Stage 1 Gemini structured extraction. **If omitted, BriefReady still runs cleanly in Stage 0 Deterministic Fallback mode** (flagging all 68+ vague scope terms, explicit negations, date/budget cues, and generating a 7-pillar `To be confirmed` brief and questions). |
| `GEMINI_MODEL` | Optional | `gemini-3.5-flash-lite` | Primary Gemini model used via `@google/genai` Interactions API (with automatic failover across `gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-3.1-flash-lite` → `gemini-4-hydrogen` on transient 503/timeout spikes). |

### 3. Start the app (one command)
```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** — **no sign-in, no database, and no external integrations required.**

---

## Verification & Testing Commands

```bash
npm test         # Runs the 15-scenario golden reliability test suite (Vitest)
npm run typecheck # Runs TypeScript strict type checking (tsc --noEmit)
npm run lint     # Runs ESLint (0 errors, 0 warnings)
npm run build    # Builds the production Next.js bundle
```

---

## Core Features Implemented

1. **Zero-Login Split-Pane Workspace (`src/components/BriefReadyWorkspace.tsx`)**
   - Instant cold-start experience with 3 realistic one-click sample presets (*Bakery Website*, *Vague 1-Liner*, *Mobile App Email*), a 1-click *Security Sample* preset, live character guard (`3–5,000` chars), animated SVG Brief Readiness gauge, interactive **7-Pillar Kickoff Audit Radar**, and upfront Privacy/PII reminder.
2. **Interactive Verbatim Request Viewer & Citation Offset Spotlight (`src/components/OriginalRequestPane.tsx`)**
   - Keeps original client wording permanently visible with clickable green (`Confirmed`), slate strikethrough (`Confirmed Out-of-Scope`), and amber dashed (`Unclear / Vague`) phrase highlights, spotlight dimming, exact character span inspector (`chars start–end`), and live 0 ms Stage 0 vague-term chips.
3. **4-Stage Tool-Verified Propose-and-Critique Pipeline (`src/app/api/analyze/route.ts`)**
   - **Stage 0 (`src/lib/pre-scanner.ts` + `src/lib/lexicon.ts`):** Pure TypeScript 0 ms pre-scanner checking a curated **68-term Ambiguity Lexicon** (`modern`, `simple`, `ASAP`, `quickly`, `if possible`, `around`, `etc`, etc.) plus date, budget/currency, explicit negation, and prompt-injection cues with exact `[start, end]` offsets.
   - **Stage 1 (`src/lib/gemini-extractor.ts`):** Calls Google's Gemini API via `@google/genai` (`ai.interactions.create`, `store: false`, `thinking_level: "low"`) using `gemini-3.5-flash-lite` as the low-latency primary model with automatic failover (`gemini-3.8-flash` → `gemini-3.1-flash-lite` → `gemini-4-hydrogen`), `<client_request>...</client_request>` XML prompt-injection isolation, strict JSON Schema structured output, runtime Zod validation, and 1× automatic schema retry.
   - **Stage 2 (`src/lib/verifier.ts`):** Deterministic TypeScript verification gate enforcing:
     - **Exact / normalized substring check** (maps quotes back to exact raw character offsets; blocks hallucinated/paraphrased quotes).
     - **Negation -> Confirmed Out-of-Scope classifier** (catches `"we don't need payments"` / `"no admin panel"` so exclusions never appear in deliverables or follow-up questions).
     - **Soft modifier & missing-currency downgrader** (downgrades tentative timelines like `"before Jan 20 if possible"` and currency-less/approximate budgets like `"around 25k"` to `Unclear`).
     - **Entity & Summary-Drift guard** (blocks unquoted third-party tools like `Stripe`, `webhooks`, `WordPress`, `React`, or invented quantities like `5 pages` / `2 weeks`).
     - Up to **1× constrained repair pass** on failing claims, followed by transparent auto-downgrade with auditable badges and an inspectable **Verification Gate Inspector** modal.
   - **Stage 3 (`src/lib/composer.ts`):** Computes the deterministic **7-Pillar Brief Readiness Score** (`Math.round((confirmedPillars / 7) * 100)`), maps non-overlapping highlights, builds the Confirmed-only brief & deliverables checklist, and suppresses redundant follow-up questions about Out-of-Scope items.
4. **Inline-Editable Grounded Brief, Confirmed-Only Checklist & Printable Sign-Off Sheet (`src/components/EditableBriefPanel.tsx`, `src/components/PrintableBriefSheet.tsx`)**
   - Unresolved fields stay explicitly stamped `To be confirmed`. Freelancers can inline-edit or resolve any brief field (dynamically updating the Readiness gauge, 7-Pillar Radar, and `Resolved in Brief` tags on questions), reset edits back to `To be confirmed`, check/edit/add/delete checklist deliverables, and print/save an executive 1-page **PDF Sign-Off Brief** in one click.
5. **Verification Engine & Guardrail Diagnostics (`src/components/PipelineTraceModal.tsx`)**
   - Inspect live Stage 0/1/2/3 verification metrics on any brief, or open **Guardrails** to run 4 automated regression checks (vendor drift, fabricated quotes, misclassified exclusions, embedded directives) directly against `runStage2VerificationGate()` in real time.
6. **Risk-Prioritized Client Questions & 1-Click Multi-Format Copy (`src/components/ClientQuestionsPanel.tsx` + `src/lib/formatters.ts`)**
   - Generates 3–6 concise, jargon-free questions ranked `P0 (Blocker)`, `P1 (Clarification)`, and `P2 (Alignment)` with include/exclude checkboxes, inline editing, custom question entry, and 1-click copy tailored for **WhatsApp**, **Email**, **Markdown**, and **Full Grounded Brief Markdown**.
7. **Zero-Crash Graceful Degradation**
   - Empty, too-short, >5,000-char, malformed JSON, XSS, and prompt-injection payloads are validated cleanly. Rapid repeat clicks abort stale requests cleanly. Missing API keys, upstream timeouts, or per-IP rate limits gracefully activate **Stage 0 Deterministic Fallback** instead of crashing.

---

## Architecture Overview

```text
Raw Pasted Client Message
   │
   ▼  Input Guard (3–5,000 chars) + Per-IP Rate Limiter + XML Fence Isolation
[Stage 0] Deterministic Pre-Scanner (TypeScript, ~0 ms)
   │  68-term Ambiguity Lexicon + Date/Budget/Negation/Injection Regexes
   ▼
[Stage 1] Gemini Structured Extractor (gemini-3.5-flash-lite + failover, store: false, Zod)
   │  Untrusted Proposal across 7 Canonical Kickoff Pillars (+ 1x Schema Retry)
   ▼
[Stage 2] Deterministic TypeScript Verification Gate
   │  Substring Match + Negation Reclassification + Soft/Currency Check + Entity-Drift Guard
   │  └── Violation detected? -> Up to 1x Constrained Repair Pass -> Auto-Downgrade to Unclear
   ▼
[Stage 3] Grounded Composer & Deterministic Readiness Scorer
   │  Highlight Spans · 7-Pillar Score · Editable Brief (TBC) · Confirmed Checklist · P0/P1/P2 Qs
   ▼
Split-Pane Interactive UI + 1-Click Copy (WhatsApp · Email · Full Brief Markdown)
```

*(If Stage 1 is unavailable or `GEMINI_API_KEY` is unset, Stage 0 feeds directly into Stage 3's Fallback Composer.)*

---

## Product Roadmap (Next 3 Priorities)

The next three planned milestones keep BriefReady's deterministic verification gate at the core:

1. **Client Reply Merge (Diff-Based `To be confirmed` Resolution):** Allow freelancers to paste the client's follow-up WhatsApp/email reply alongside the original brief so BriefReady runs the same Stage 2 citation gate on the reply, automatically promotes newly answered `To be confirmed` fields to `Confirmed` with updated quotes, and highlights what changed. *Why:* Closes the real two-message loop before quoting without forcing clients into external forms.
2. **Domain Completeness Lenses (Website · Mobile App · Design/Branding):** Add a lightweight project-type selector that refines which sub-checks are flagged under the 7 pillars (e.g., App Store/Play Store account ownership for Mobile Apps vs. domain/SSL handoff for Websites). *Why:* Cuts generic follow-up questions and surfaces domain-specific blind spots that cause real freelance rework.
3. **Code-Mixed Regional Chat Support (Hinglish / Tanglish) & Clean PDF Sign-Off Export:** Expand the Stage 0 Ambiguity Lexicon and quote normalizer to handle informal Hinglish/Tanglish client messages common among Indian freelancers and SMBs, paired with a one-click print/PDF client sign-off sheet. *Why:* Meets Indian freelancers inside the exact WhatsApp conversations they receive daily.

---

## Privacy, Security & Transparent AI Disclosure

- **Ephemeral Client Data:** BriefReady has no login wall and does not store client messages in any database. Text is transmitted strictly server-side from `/api/analyze` to Google's Gemini API with `store: false` so messages are not retained by the Interactions API. An upfront privacy reminder advises users to strip phone numbers, NDA clauses, or payment details before pasting.
- **Runtime AI:** Uses Google's Gemini API (`gemini-3.5-flash-lite` with automatic failover to `gemini-3.8-flash` / `gemini-3.1-flash-lite` / `gemini-4-hydrogen` via `@google/genai`) strictly as an untrusted Stage 1 structured extractor, gated deterministically in TypeScript by Stage 2 before any claim enters the Confirmed Brief.
- **Development AI Assistance:** AI coding assistance (**Antigravity**) was used to accelerate UI scaffolding, TypeScript boilerplate, test authoring, and debugging; all architecture decisions, verification rules, edge-case testing, and product scope were directed and verified by Yogendra Prasad N.
