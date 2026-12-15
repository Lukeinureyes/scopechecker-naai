// Đọc địa chỉ và key công khai của Supabase từ biến môi trường.
// Chỉ ghi TÊN biến ở đây; giá trị nằm trong .env.local (trên máy) hoặc Vercel.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Đã cài kết nối Supabase chưa */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/**
 * Chế độ bản thử: chỉ khi CHƯA cài Supabase và đang chạy trên máy (npm run dev).
 * Bản đưa lên mạng (Vercel) không bao giờ ở chế độ này: thiếu cài đặt thì không ai vào được.
 */
export const demoMode = !supabaseConfigured && process.env.NODE_ENV !== "production";

/** Tên hiển thị: lấy họ tên đã lưu, không có thì lấy phần trước @ của email */
export function displayName(email?: string | null, meta?: Record<string, unknown> | null): string {
  const full = typeof meta?.full_name === "string" ? meta.full_name.trim() : "";
  if (full) return full;
  return (email ?? "").split("@")[0] || "?";
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const pick = parts.length >= 2 ? parts[parts.length - 2][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return pick.toUpperCase();
}
