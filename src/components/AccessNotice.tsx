"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { createWorkspaceAction } from "@/app/(app)/workspace-actions";
import { useStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

/**
 * Đã đăng nhập nhưng chưa dùng được app: hiện thông báo thay cho trang.
 * - setup: app chưa có workspace, người đầu tiên đăng nhập tạo workspace và làm trưởng nhóm
 * - none: chưa được thêm vào workspace, hoặc đã bị khóa
 * - error: không tải được dữ liệu
 */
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
  if (access === "setup") return <WorkspaceSetup onLogout={logout} />;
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

function WorkspaceSetup({ onLogout }: { onLogout: () => void }) {
  const t = useTranslations("access");
  const tc = useTranslations("common");
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) {
      setError(t("setupErrName"));
      return;
    }
    setBusy(true);
    setError("");
    const res = await createWorkspaceAction(name).catch(() => ({ ok: false as const, error: "generic" as const }));
    if (!res.ok) {
      setBusy(false);
      setError(t(`setupErr.${res.error}`));
      if (res.error === "exists") router.refresh();
      return;
    }
    // Tải lại cả trang để đọc dữ liệu mới với quyền trưởng nhóm
    window.location.assign("/");
  };

  return (
    <main className="container tight">
      <form className="card stack" style={{ padding: 32, gap: 16 }} onSubmit={submit}>
        <div className="stack" style={{ gap: 6 }}>
          <h1 style={{ fontSize: 22 }}>{t("setupTitle")}</h1>
          <p style={{ fontSize: 15, color: "var(--ink-2)" }}>{t("setupSub")}</p>
        </div>
        <div className="field">
          <label htmlFor="ws-name">{t("setupName")}</label>
          <input id="ws-name" className="input" value={name} maxLength={80} placeholder={t("setupPlaceholder")} onChange={(e) => setName(e.target.value)} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t("setupBusy") : t("setupSubmit")}</button>
          <button type="button" className="btn btn-secondary" onClick={onLogout}>{tc("logout")}</button>
        </div>
      </form>
    </main>
  );
}
