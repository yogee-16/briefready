import { NextRequest, NextResponse } from "next/server";
import {
  buildStage0FallbackAnalysis,
  composeVerifiedAnalysis,
} from "@/lib/composer";
import {
  runConstrainedRepairPass,
  runStage1GeminiExtraction,
} from "@/lib/gemini-extractor";
import { runStage0PreScanner } from "@/lib/pre-scanner";
import { checkRateLimit } from "@/lib/rate-limit";
import { AnalyzeRequestSchema } from "@/lib/types";
import { runStage2VerificationGate } from "@/lib/verifier";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "local";
}

function summarizeFallbackReason(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes("GEMINI_API_KEY_MISSING")) {
    return "GEMINI_API_KEY is not configured on this server. Running deterministic Stage 0 Pre-Scanner fallback so you can still inspect vague terms and generate a zero-assumption brief.";
  }
  if (/429|quota|rate/i.test(msg)) {
    return "Gemini API rate limit reached momentarily. Running deterministic Stage 0 Pre-Scanner fallback — try re-analyzing in a moment.";
  }
  if (/abort|timeout/i.test(msg)) {
    return "Gemini API timed out. Running deterministic Stage 0 Pre-Scanner fallback so your workflow never stalls.";
  }
  if (/402|prepayment|billing/i.test(msg)) {
    return "Gemini API project billing/prepay credits need attention. Running deterministic Stage 0 Pre-Scanner fallback so your workflow never stalls.";
  }
  if (/401|403|API_KEY_INVALID|permission/i.test(msg)) {
    return "Gemini API key was rejected by the upstream service. Running deterministic Stage 0 Pre-Scanner fallback.";
  }
  return "AI extraction encountered a temporary upstream error. Running deterministic Stage 0 Pre-Scanner fallback so zero assumptions are invented.";
}

export async function POST(request: NextRequest) {
  const started = performance.now();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body. Please submit `{ text: string }`." },
      { status: 400 }
    );
  }

  // 1. Input Guard (non-empty, >= 3 chars, <= 5,000 chars)
  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid input.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const rawText = parsed.data.text;

  // 2. Stage 0 — Deterministic Ambiguity Pre-Scanner (0 ms)
  const stage0 = runStage0PreScanner(rawText);

  // 3. Per-IP Rate Limit Guard (falls back gracefully to Stage 0 instead of hard-crashing UI)
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    const fallback = buildStage0FallbackAnalysis(
      rawText,
      stage0,
      `Per-IP AI rate limit reached (retry AI extraction in ~${rate.retryAfterSeconds}s). Showing deterministic Stage 0 scan.`,
      Math.round(performance.now() - started)
    );
    return NextResponse.json(fallback, {
      status: 200,
      headers: {
        "X-BriefReady-Mode": "stage0-fallback-rate-limited",
        "Retry-After": String(rate.retryAfterSeconds),
      },
    });
  }

  // 4. Stage 1 (Gemini Structured Extraction) -> Stage 2 (Deterministic Verification Gate) -> Optional 1x Repair -> Stage 3
  try {
    const stage1 = await runStage1GeminiExtraction(rawText, stage0);
    let proposal = stage1.proposal;
    let stage2 = runStage2VerificationGate(rawText, proposal, stage0);
    let repairAttempted = false;

    // Up to 1 constrained repair pass if Stage 2 catches unverified quotes or entity drift
    if (stage2.repairIssues.length > 0) {
      repairAttempted = true;
      const repairedProposal = await runConstrainedRepairPass(
        rawText,
        proposal,
        stage2.repairIssues,
        stage1.modelUsed
      );
      if (repairedProposal) {
        proposal = repairedProposal;
        stage2 = runStage2VerificationGate(rawText, proposal, stage0);
      }
    }

    const result = composeVerifiedAnalysis({
      rawText,
      projectTitle: proposal.projectSummaryTitle || "Client Project Request",
      stage0,
      stage2,
      rawQuestions: proposal.questions,
      mode: "gemini_verified",
      modelUsed: stage1.modelUsed,
      fallbackReason: null,
      repairAttempted,
      schemaRetryAttempted: stage1.schemaRetryAttempted,
      pipelineLatencyMs: Math.round(performance.now() - started),
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "X-BriefReady-Mode": "gemini-verified",
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    });
  } catch (error) {
    // Zero-crash guarantee: gracefully return deterministic Stage 0 fallback
    const fallbackReason = summarizeFallbackReason(error);
    const fallback = buildStage0FallbackAnalysis(
      rawText,
      stage0,
      fallbackReason,
      Math.round(performance.now() - started)
    );
    return NextResponse.json(fallback, {
      status: 200,
      headers: {
        "X-BriefReady-Mode": "stage0-fallback",
      },
    });
  }
}
