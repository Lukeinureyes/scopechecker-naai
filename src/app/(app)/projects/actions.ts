"use server";

// Nút "AI tách hạng mục" ở màn Soạn và chốt phạm vi.
import { fakeSplitScope } from "@/lib/mock-data";
import { AiError, type AiErrorCode, aiConfigured } from "@/lib/ai/gemini";
import { MAX_SCOPE_CHARS, type ScopeDraft, splitScope } from "@/lib/ai/scope";
import { demoMode } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type ExtractResult =
  | { ok: true; items: ScopeDraft[] }
  | { ok: false; error: AiErrorCode | "tooLong" | "empty" | "noAccess"; ref?: string };

export async function extractScope(raw: string): Promise<ExtractResult> {
  const text = String(raw ?? "").trim();
  if (!text) return { ok: false, error: "empty" };
  if (text.length > MAX_SCOPE_CHARS) return { ok: false, error: "tooLong" };

  // Bản thử trên máy, chưa có key AI: dùng cách tách mẫu để vẫn bấm thử được.
  if (demoMode && !aiConfigured()) return { ok: true, items: fakeSplitScope(text) };

  // Chỉ trưởng nhóm đang đăng nhập mới được dùng AI (tránh người lạ dùng hết lượt miễn phí).
  if (!demoMode) {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims?.claims) return { ok: false, error: "noAccess" };
    const { data: leader, error } = await supabase.rpc("is_leader");
    if (error || leader !== true) return { ok: false, error: "noAccess" };
  }

  try {
    return { ok: true, items: await splitScope(text) };
  } catch (e) {
    return e instanceof AiError ? { ok: false, error: e.code, ref: e.ref } : { ok: false, error: "generic" };
  }
}
