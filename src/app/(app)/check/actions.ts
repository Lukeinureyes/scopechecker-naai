"use server";

// Nút "Kiểm tra" ở màn Kiểm tra tin nhắn: chạy agent AI ở máy chủ.
import { randomUUID } from "node:crypto";
import { AI_MODEL, AI_THINKING_LEVEL, AiError, type AiErrorCode, aiConfigured } from "@/lib/ai/gemini";
import { MAX_MESSAGE_CHARS, type StepSummary, checkMessageWithAgent } from "@/lib/ai/check";
import { fakeCheck } from "@/lib/mock-data";
import { fetchAll } from "@/lib/remote";
import { demoMode } from "@/lib/supabase/config";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import type { CheckResult } from "@/lib/types";

export type CheckResponse =
  | { ok: true; results: CheckResult[]; steps: StepSummary[]; calls: number; checkId?: string }
  | { ok: false; error: AiErrorCode | "tooLong" | "empty" | "noAccess" | "notLocked"; ref?: string };

export async function checkMessage(projectId: string, message: string): Promise<CheckResponse> {
  const text = String(message ?? "").trim();
  if (!text) return { ok: false, error: "empty" };
  if (text.length > MAX_MESSAGE_CHARS) return { ok: false, error: "tooLong" };

  // Bản thử trên máy, chưa có key AI: dùng kết quả mẫu để vẫn bấm thử được.
  if (demoMode && !aiConfigured()) {
    const results = fakeCheck(projectId, text);
    return {
      ok: true,
      results,
      calls: 0,
      steps: [
        { tool: "get_locked_scope", n: 0 },
        { tool: "get_rates", n: 0 },
        { tool: "find_past_requests", n: 0 },
        { tool: "submit_results", n: results.length },
      ],
    };
  }
  if (demoMode) return { ok: false, error: "noAccess" };

  // Ai đang hoạt động trong nhóm (trưởng nhóm hoặc thành viên) đều được kiểm tra tin nhắn.
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "noAccess" };
  const supabase = await createClient();
  let state;
  try {
    state = await fetchAll(supabase, user.id);
  } catch {
    return { ok: false, error: "generic" };
  }
  if (!state.role) return { ok: false, error: "noAccess" };
  const project = state.data.projects.find((p) => p.id === projectId);
  if (!project) return { ok: false, error: "noAccess" };
  if (project.scopeStatus !== "locked") return { ok: false, error: "notLocked" };
  const clientName = project.clientName ?? state.data.clients.find((c) => c.id === project.clientId)?.name ?? "";

  try {
    const out = await checkMessageWithAgent({
      project,
      clientName,
      message: text,
      workTypes: state.data.workTypes,
      past: state.data.requests.filter((r) => r.projectId === project.id),
    });
    // Ghi lại lần kiểm tra (để theo dõi lượt AI đã dùng). Lỗi ở đây không làm hỏng kết quả.
    const checkId = randomUUID();
    const { error } = await supabase.from("checks").insert({
      id: checkId,
      project_id: project.id,
      message: text,
      sent_by: user.name,
      model: AI_MODEL,
      thinking_level: String(AI_THINKING_LEVEL).toLowerCase(),
      tokens: out.tokens,
    });
    if (error) console.error("Không ghi được lần kiểm tra:", error.message);
    return { ok: true, results: out.results, steps: out.steps, calls: out.calls, checkId: error ? undefined : checkId };
  } catch (e) {
    return e instanceof AiError ? { ok: false, error: e.code, ref: e.ref } : { ok: false, error: "generic" };
  }
}
