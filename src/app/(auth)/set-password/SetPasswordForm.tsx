"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { IconCheck, IconCircle } from "@/components/Icons";
import { CURRENT_USERS, DEMO_INVITE } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/client";
import type { AuthUser } from "@/lib/supabase/server";

type Props = { demo: boolean; configured: boolean; user: AuthUser | null };

export default function SetPasswordForm({ demo, configured, user }: Props) {
  const t = useTranslations("setPassword");
  const tl = useTranslations("login");
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"invite" | "reset">(params.get("mode") === "reset" ? "reset" : "invite");
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const pw2Ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invite = mode === "invite";
  const r1 = pw1.length >= 8;
  const r2 = pw1.length > 0 && pw1 === pw2;
  const valid = r1 && r2;

  const finish = async () => {
    if (demo) {
      router.push(invite ? "/" : "/login");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await createClient().auth.updateUser({ password: pw1 });
    if (err) {
      setBusy(false);
      setError(t("errGeneric"));
      return;
    }
    // Đặt mật khẩu xong là đã đăng nhập luôn
    router.replace("/");
    router.refresh();
  };

  // Chưa có phiên đăng nhập từ link trong email: link hết hạn hoặc mở trực tiếp
  if (!demo && !user) {
    return (
      <main className="auth-main" style={{ paddingTop: 40 }}>
        <div className="auth-card">
          <div>
            <h1>{configured ? t("expiredTitle") : tl("title")}</h1>
            <p className="lead">{configured ? t("expiredSub") : tl("notConfigured")}</p>
          </div>
          <Link href="/login" className="btn btn-primary btn-lg btn-block" style={{ borderRadius: 10 }}>
            {configured ? t("expiredCta") : tl("back")}
          </Link>
        </div>
      </main>
    );
  }

  const name = user?.name ?? DEMO_INVITE.name;
  const email = user?.email ?? (invite ? DEMO_INVITE.email : CURRENT_USERS.leader.email);

  const rules = [
    { ok: r1, text: t("rule1") },
    { ok: r2, text: t("rule2") },
  ];

  return (
    <main className="auth-main" style={{ paddingTop: 40 }}>
      {demo && (
        <div className="demo-box" role="group" aria-label={t("demoLabel")}>
          <span>{t("demoLabel")}</span>
          <div className="seg bare">
            <button type="button" aria-pressed={invite} onClick={() => setMode("invite")}>{t("modeInvite")}</button>
            <button type="button" aria-pressed={!invite} onClick={() => setMode("reset")}>{t("modeReset")}</button>
          </div>
        </div>
      )}
      <form
        className="auth-card wide"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid && !busy) finish();
        }}
      >
        <div>
          <h1>{invite ? t("inviteTitle", { name }) : t("resetTitle")}</h1>
          <p className="lead" style={{ color: "var(--ink-2)" }}>
            {!invite ? t("resetSub") : demo ? t("inviteSub", { leader: DEMO_INVITE.invitedBy }) : t("inviteSubGeneric")}
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: "12px 14px", background: "var(--bg)", borderRadius: 10 }}>
          <span className="hint" style={{ fontSize: 13 }}>{t("account")}</span>
          <b style={{ fontWeight: 600 }}>{email}</b>
        </div>
        <div className="field">
          <label htmlFor="pw1">{t("newPw")}</label>
          <input
            id="pw1" className="input" type="password" autoComplete="new-password" enterKeyHint="next"
            value={pw1} onChange={(e) => setPw1(e.target.value)}
            onKeyDown={(e) => {
              // Enter ở ô thứ nhất: nếu đã đạt thì lưu, chưa đạt thì chuyển xuống ô dưới
              if (e.key === "Enter" && !valid) {
                e.preventDefault();
                pw2Ref.current?.focus();
              }
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="pw2">{t("confirmPw")}</label>
          <input id="pw2" ref={pw2Ref} className="input" type="password" autoComplete="new-password" enterKeyHint="go" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </div>
        <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
          {rules.map((r) => (
            <li key={r.text} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, color: r.ok ? "#166534" : "var(--ink-2)" }}>
              {r.ok ? <IconCheck size={18} color="#166534" /> : <IconCircle />}
              <span>{r.text} <b style={{ fontWeight: 600 }}>{r.ok ? t("ok") : t("notYet")}</b></span>
            </li>
          ))}
        </ul>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ borderRadius: 10 }} disabled={!valid || busy}>
          {busy ? t("saving") : invite ? t("ctaInvite") : t("ctaReset")}
        </button>
        <p className="hint" style={{ textAlign: "center" }}>{t("tip")}</p>
      </form>
    </main>
  );
}
