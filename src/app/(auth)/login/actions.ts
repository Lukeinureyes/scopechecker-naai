"use server";

import { type DemoKind, demoAccount } from "@/lib/demo/accounts";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Có tài khoản demo hay chưa (đã cài email và mật khẩu demo) */
export async function demoAvailable() {
  return Boolean(demoAccount("owner"));
}

export type DemoResult = { ok: true } | { ok: false; error: "noWorkspace" | "generic" };

/**
 * Đăng nhập bằng một trong 2 tài khoản demo (Owner hoặc Member). Email và mật khẩu demo chỉ nằm ở máy chủ.
 * Key quản trị CHỈ dùng ở đây, để tạo / đặt lại tài khoản demo và giữ đúng vai của nó.
 * Mọi việc đọc, ghi dữ liệu sau khi đăng nhập (kể cả trợ lý AI) đều dùng phiên đăng nhập của tài khoản demo.
 */
export async function demoLogin(kind: DemoKind = "owner"): Promise<DemoResult> {
  try {
    return await signInDemo(kind);
  } catch {
    return { ok: false, error: "generic" };
  }
}

async function signInDemo(kind: DemoKind): Promise<DemoResult> {
  const acc = demoAccount(kind);
  const admin = createAdminClient();
  if (!acc || !admin) return { ok: false, error: "generic" };

  // Chưa có workspace thì chưa cho dùng thử: người thật đăng nhập đầu tiên phải là chủ workspace.
  const ws = await admin.from("workspace").select("id").limit(1);
  if (ws.error) return { ok: false, error: "generic" };
  if (!ws.data?.length) return { ok: false, error: "noWorkspace" };

  const supabase = await createClient();
  let signed = await supabase.auth.signInWithPassword({ email: acc.email, password: acc.password });
  if (signed.error) {
    // Tài khoản demo chưa có, hoặc ai đó đã đổi mật khẩu: tạo lại / đặt lại
    let userId: string | null = null;
    for (let page = 1; page <= 10 && !userId; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
      if (error) return { ok: false, error: "generic" };
      userId = data.users.find((u) => u.email?.toLowerCase() === acc.email.toLowerCase())?.id ?? null;
      if (data.users.length < 100) break;
    }
    const fix = userId
      ? await admin.auth.admin.updateUserById(userId, { password: acc.password, ban_duration: "none" })
      : await admin.auth.admin.createUser({ email: acc.email, password: acc.password, email_confirm: true, user_metadata: { full_name: acc.name } });
    if (fix.error) return { ok: false, error: "generic" };
    signed = await supabase.auth.signInWithPassword({ email: acc.email, password: acc.password });
    if (signed.error) return { ok: false, error: "generic" };
  }
  await ensureDemoMember(kind, signed.data.user?.id, acc);
  return { ok: true };
}

/**
 * Giữ tài khoản demo ở đúng vai: demo Owner là trưởng nhóm, demo Member là thành viên phụ trách
 * vài khách mẫu. Cả hai được bảo vệ (không ai khóa hay đổi vai được). Lỗi ở đây thì bỏ qua.
 */
async function ensureDemoMember(kind: DemoKind, userId: string | undefined, acc: { email: string; name: string }) {
  const admin = createAdminClient();
  if (!admin || !userId) return;
  try {
    const { error } = await admin.from("members").upsert(
      {
        user_id: userId,
        name: acc.name,
        email: acc.email,
        role: kind === "owner" ? "leader" : "member",
        status: "active",
        protected: true,
        demo: kind,
      },
      { onConflict: "user_id" },
    );
    if (error) console.error("Không cập nhật được thành viên demo:", error.message);
    if (kind === "member") {
      const sync = await admin.rpc("sync_demo_member");
      if (sync.error) console.error("Không giao việc mẫu cho demo Member:", sync.error.message);
    }
  } catch {}
}
