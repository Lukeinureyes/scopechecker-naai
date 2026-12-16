"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Có tài khoản demo hay chưa (đã cài email và mật khẩu demo) */
export async function demoAvailable() {
  return Boolean(process.env.DEMO_EMAIL && process.env.DEMO_PASSWORD);
}

/**
 * Đăng nhập bằng tài khoản demo. Email và mật khẩu demo chỉ nằm ở máy chủ.
 * Nếu tài khoản demo chưa có, hoặc ai đó đã đổi mật khẩu, app tự tạo lại / đặt lại bằng key quản trị.
 */
export async function demoLogin(): Promise<{ ok: boolean }> {
  try {
    return await signInDemo();
  } catch {
    return { ok: false };
  }
}

async function signInDemo(): Promise<{ ok: boolean }> {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) return { ok: false };

  const supabase = await createClient();
  const first = await supabase.auth.signInWithPassword({ email, password });
  if (!first.error) {
    await ensureDemoLeader(first.data.user?.id, email);
    return { ok: true };
  }

  const admin = createAdminClient();
  if (!admin) return { ok: false };

  // Tìm tài khoản demo theo email
  let userId: string | null = null;
  for (let page = 1; page <= 10 && !userId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error) return { ok: false };
    userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id ?? null;
    if (data.users.length < 100) break;
  }

  const fix = userId
    ? await admin.auth.admin.updateUserById(userId, { password, ban_duration: "none" })
    : await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Demo" } });
  if (fix.error) return { ok: false };

  const second = await supabase.auth.signInWithPassword({ email, password });
  if (second.error) return { ok: false };
  await ensureDemoLeader(second.data.user?.id, email);
  return { ok: true };
}

/**
 * Tài khoản demo luôn là Trưởng nhóm đang hoạt động và được bảo vệ (không ai khóa hay đổi vai được),
 * để người xem thử thấy đủ mọi chức năng. Lỗi ở đây (ví dụ kho dữ liệu chưa cài bảng) thì bỏ qua.
 */
async function ensureDemoLeader(userId: string | undefined, email: string) {
  const admin = createAdminClient();
  if (!admin || !userId) return;
  try {
    const { error } = await admin
      .from("members")
      .upsert({ user_id: userId, name: "Demo", email, role: "leader", status: "active", protected: true }, { onConflict: "user_id" });
    if (error) console.error("Không cập nhật được thành viên demo:", error.message);
  } catch {}
}
