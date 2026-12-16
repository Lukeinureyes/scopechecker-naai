"use server";

// Người đầu tiên đăng nhập tạo workspace và trở thành trưởng nhóm (owner).
// Gọi hàm create_workspace trong kho dữ liệu bằng phiên đăng nhập của chính người đó (không dùng key quản trị).
import { isDemoEmail } from "@/lib/demo/accounts";
import { createClient, getAuthUser } from "@/lib/supabase/server";

export async function createWorkspaceAction(name: string): Promise<{ ok: true } | { ok: false; error: "demo" | "name" | "exists" | "generic" }> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "generic" };
  // Tài khoản dùng thử không được tạo workspace (người thật phải là chủ)
  if (isDemoEmail(user.email)) return { ok: false, error: "demo" };
  const clean = name.trim();
  if (!clean || clean.length > 80) return { ok: false, error: "name" };
  const { error } = await (await createClient()).rpc("create_workspace", { p_name: clean });
  if (!error) return { ok: true };
  console.error("Không tạo được workspace:", error.message);
  return { ok: false, error: error.message.includes("đã được tạo") ? "exists" : "generic" };
}
