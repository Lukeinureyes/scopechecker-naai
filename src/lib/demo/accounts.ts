// Hai tài khoản dùng thử. CHỈ dùng ở phía máy chủ: email và mật khẩu nằm trong biến môi trường
// DEMO_EMAIL và DEMO_PASSWORD (trên Vercel), không bao giờ gửi xuống trình duyệt.
import "server-only";

export type DemoKind = "owner" | "member";

/** Email của tài khoản demo Member: thêm "+member" vào trước dấu @ của DEMO_EMAIL */
function memberEmail(email: string) {
  const at = email.lastIndexOf("@");
  return at > 0 ? `${email.slice(0, at)}+member${email.slice(at)}` : "";
}

export function demoAccount(kind: DemoKind): { email: string; password: string; name: string } | null {
  const email = process.env.DEMO_EMAIL ?? "";
  const password = process.env.DEMO_PASSWORD ?? "";
  if (!email || !password) return null;
  return kind === "owner"
    ? { email, password, name: "Demo Owner" }
    : { email: memberEmail(email), password, name: "Demo Member" };
}

/** Email này có phải của một tài khoản demo không */
export function isDemoEmail(email: string | null | undefined) {
  const e = (email ?? "").toLowerCase();
  if (!e) return false;
  return (["owner", "member"] as const).some((k) => demoAccount(k)?.email.toLowerCase() === e);
}
