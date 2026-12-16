"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

/** Đã đăng nhập nhưng chưa có quyền (bị khóa, chưa vào nhóm) hoặc không tải được dữ liệu: hiện thông báo thay cho trang. */
export default function AccessNotice({ children }: { children: React.ReactNode }) {
  const t = useTranslations("access");
  const tc = useTranslations("common");
  const { access } = useStore();
  const router = useRouter();
  if (access === "ok" || access === "local") return <>{children}</>;
  const logout = async () => {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  };
  const kind = access === "none" ? "none" : "error";
  return (
    <main className="container tight">
      <div className="card" role="alert" style={{ padding: 32, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
        <h1 style={{ fontSize: 20 }}>{t(`${kind}Title`)}</h1>
        <p style={{ fontSize: 15, color: "var(--ink-2)" }}>{t(`${kind}Sub`)}</p>
        <div className="row">
          {kind === "error" && <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>{tc("reload")}</button>}
          <button type="button" className="btn btn-secondary" onClick={logout}>{tc("logout")}</button>
        </div>
      </div>
    </main>
  );
}
