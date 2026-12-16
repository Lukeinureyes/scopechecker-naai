import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { type RemoteState, fetchAll } from "@/lib/remote";
import { SUPABASE_ANON_KEY, SUPABASE_URL, displayName, initialsOf, supabaseConfigured } from "./config";

/** Kết nối Supabase dùng ở phía máy chủ, đọc phiên đăng nhập từ cookie */
export async function createClient() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Gọi từ trang (không phải route) thì không ghi được cookie; proxy.ts đã làm mới phiên rồi.
        }
      },
    },
  });
}

export type AuthUser = { id: string; name: string; initials: string; email: string };

/** Người đang đăng nhập (hoặc null) */
export async function getAuthUser(): Promise<AuthUser | null> {
  if (!supabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (!c) return null;
  const email = typeof c.email === "string" ? c.email : "";
  const name = displayName(email, (c.user_metadata as Record<string, unknown>) ?? null);
  return { id: String(c.sub ?? ""), name, initials: initialsOf(name), email };
}

/** Tải dữ liệu của app cho người đang đăng nhập. Lỗi (ví dụ chưa chạy supabase/setup.sql) thì trả về null. */
export async function loadRemote(user: AuthUser | null): Promise<RemoteState | null> {
  if (!user) return null;
  try {
    return await fetchAll(await createClient(), user.id);
  } catch (e) {
    console.error("Không tải được dữ liệu từ Supabase:", e instanceof Error ? e.message : e);
    return null;
  }
}
