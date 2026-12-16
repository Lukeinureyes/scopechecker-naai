"use server";

// Trang "Thử độ chính xác": chạy agent với một tin nhắn mẫu trong bộ thử.
import { AiError, type AiErrorCode, aiConfigured } from "@/lib/ai/gemini";
import { checkMessageWithAgent } from "@/lib/ai/check";
import { EVAL_CASES } from "@/lib/ai/eval-cases";
import { clients, projects, requests, workTypes } from "@/lib/mock-data";
import { demoMode } from "@/lib/supabase/config";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import type { Kind } from "@/lib/types";

export type EvalAnswer = { request: string; kind: Kind; item: string; reason: string };

export type EvalResponse =
  | { ok: true; answers: EvalAnswer[]; calls: number }
  | { ok: false; error: AiErrorCode | "noAccess" | "noAiLocal" | "unknownCase"; ref?: string };

export async function runEvalCase(caseId: string): Promise<EvalResponse> {
  const c = EVAL_CASES.find((x) => x.id === caseId);
  if (!c) return { ok: false, error: "unknownCase" };
  if (demoMode) return { ok: false, error: aiConfigured() ? "noAccess" : "noAiLocal" };

  // Chỉ trưởng nhóm được chạy, vì mỗi lần chạy tốn lượt AI chung của cả nhóm.
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "noAccess" };
  const supabase = await createClient();
  const { data: leader, error } = await supabase.rpc("is_leader");
  if (error || leader !== true) return { ok: false, error: "noAccess" };

  const project = projects.find((p) => p.id === c.projectId);
  if (!project) return { ok: false, error: "unknownCase" };
  const clientName = clients.find((x) => x.id === project.clientId)?.name ?? "";

  try {
    const out = await checkMessageWithAgent({
      project,
      clientName,
      message: c.message,
      workTypes,
      past: requests.filter((r) => r.projectId === project.id),
    });
    return {
      ok: true,
      calls: out.calls,
      answers: out.results.map((r) => ({ request: r.request, kind: r.kind, item: r.item, reason: r.reason })),
    };
  } catch (e) {
    return e instanceof AiError ? { ok: false, error: e.code, ref: e.ref } : { ok: false, error: "generic" };
  }
}
