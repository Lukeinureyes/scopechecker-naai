"use server";

// Trợ lý chat: chạy agent AI ở máy chủ để trả lời câu hỏi về dự án.
import { AiError, type AiErrorCode, aiConfigured } from "@/lib/ai/gemini";
import { type ChatTurn, MAX_QUESTION_CHARS, type ToolUse, askAssistant } from "@/lib/ai/assistant";
import { fetchAll } from "@/lib/remote";
import { demoMode } from "@/lib/supabase/config";
import { createClient, getAuthUser } from "@/lib/supabase/server";

export type AskResponse =
  | { ok: true; text: string; uses: ToolUse[]; calls: number }
  | { ok: false; error: AiErrorCode | "tooLong" | "empty" | "noAccess" | "noAiLocal"; ref?: string };

export async function ask(history: ChatTurn[], question: string): Promise<AskResponse> {
  const q = String(question ?? "").trim();
  if (!q) return { ok: false, error: "empty" };
  if (q.length > MAX_QUESTION_CHARS) return { ok: false, error: "tooLong" };
  // Bản thử trên máy không có dữ liệu thật để tra
  if (demoMode) return { ok: false, error: aiConfigured() ? "noAccess" : "noAiLocal" };

  const user = await getAuthUser();
  if (!user) return { ok: false, error: "noAccess" };
  let state;
  try {
    // Đọc dữ liệu bằng phiên đăng nhập của chính người hỏi (không dùng key quản trị):
    // kho dữ liệu tự lọc, thành viên chỉ nhận được khách và dự án mình phụ trách.
    state = await fetchAll(await createClient(), user.id);
  } catch {
    return { ok: false, error: "generic" };
  }
  if (!state.role) return { ok: false, error: "noAccess" };

  const safeHistory: ChatTurn[] = (Array.isArray(history) ? history : [])
    .filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.text === "string")
    .slice(-6);
  try {
    const out = await askAssistant({ data: state.data, history: safeHistory, question: q, scope: state.role === "leader" ? "all" : "mine" });
    if (!out.text) return { ok: false, error: "bad" };
    return { ok: true, ...out };
  } catch (e) {
    return e instanceof AiError ? { ok: false, error: e.code, ref: e.ref } : { ok: false, error: "generic" };
  }
}
