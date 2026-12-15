"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { IconMail } from "@/components/Icons";
import { createClient } from "@/lib/supabase/client";
import { demoLogin } from "./actions";

type Props = { configured: boolean; demo: boolean; demoReady: boolean };

/** Chỉ cho chuyển tới trang trong app, không cho chuyển ra trang ngoài */
const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") ? v : "/");

export default function LoginForm({ configured, demo, demoReady }: Props) {
  const t = useTranslations("login");
  const router = useRouter();
  const params = useSearchParams();
  const [view, setView] = useState<"login" | "forgot" | "sent">("login");
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error") === "link" ? t("errLink") : null);

  const login = async () => {
    setError(null);
    if (demo) {
      router.push("/");
      return;
    }
    if (!configured) {
      setError(t("notConfigured"));
      return;
    }
    if (!email.trim() || !password) {
      setError(t("errEmpty"));
      return;
    }
    setBusy(true);
    const { error: err } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setBusy(false);
      setError(err.code === "invalid_credentials" ? t("errWrong") : err.status === 429 ? t("errTooMany") : t("errGeneric"));
      return;
    }
    router.replace(safeNext(params.get("next")));
    router.refresh();
  };

  const tryDemo = async () => {
    setError(null);
    if (demo) {
      router.push("/");
      return;
    }
    setDemoBusy(true);
    const res = await demoLogin().catch(() => ({ ok: false }));
    if (!res.ok) {
      setDemoBusy(false);
      setError(t("demoError"));
      return;
    }
    router.replace(safeNext(params.get("next")));
    router.refresh();
  };

  const sendReset = async () => {
    setError(null);
    if (demo) {
      setView("sent");
      return;
    }
    if (!configured) {
      setError(t("notConfigured"));
      return;
    }
    if (!email.trim()) return;
    setBusy(true);
    const next = encodeURIComponent("/set-password?mode=reset");
    const { error: err } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/confirm?next=${next}`,
    });
    setBusy(false);
    // Không cho biết email có trong nhóm hay không; chỉ báo lỗi khi bị giới hạn số lần gửi
    if (err && err.status === 429) {
      setError(t("errTooMany"));
      return;
    }
    setView("sent");
  };

  const errorBox = error && <p className="error" role="alert">{error}</p>;

  return (
    <main className="auth-main">
      <div className="auth-card">
        {view === "login" && (
          <form
            className="stack"
            style={{ gap: 24 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) login();
            }}
          >
            <div>
              <h1>{t("title")}</h1>
              <p className="lead">{t("sub")}</p>
            </div>
            {demo && <p className="note-warn">{t("demoNote")}</p>}
            {demoReady && (
              <div className="demo-try">
                <b>{t("demoTitle")}</b>
                <span>{t("demoHint")}</span>
                <button type="button" className="btn btn-primary btn-lg btn-block" style={{ borderRadius: 10 }} onClick={tryDemo} disabled={demoBusy || busy}>
                  {demoBusy ? t("demoLoading") : t("demoButton")}
                </button>
              </div>
            )}
            {demoReady && <p className="or-line"><span>{t("orAccount")}</span></p>}
            <div className="field">
              <label htmlFor="email">{t("email")}</label>
              <input id="email" className="input" type="email" autoComplete="email" placeholder={t("emailPlaceholder")} enterKeyHint="next" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pw">{t("password")}</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input id="pw" className="input" style={{ flex: "1 1 auto", minWidth: 0 }} type={showPw ? "text" : "password"} autoComplete="current-password" enterKeyHint="go" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="btn btn-secondary" style={{ borderRadius: 10, padding: "0 14px", fontSize: 15 }} onClick={() => setShowPw(!showPw)}>
                  {showPw ? t("hide") : t("show")}
                </button>
              </div>
            </div>
            {errorBox}
            <button type="submit" className={`btn ${demoReady ? "btn-secondary" : "btn-primary"} btn-lg btn-block`} style={{ borderRadius: 10 }} disabled={busy || demoBusy}>
              {busy ? t("loading") : t("submit")}
            </button>
            <button type="button" className="btn-link underline" style={{ alignSelf: "center" }} onClick={() => { setError(null); setView("forgot"); }}>{t("forgot")}</button>
            <p className="muted" style={{ paddingTop: 20, borderTop: "1px solid var(--line)", fontSize: 15, textAlign: "center" }}>{t("noSignup")}</p>
          </form>
        )}

        {view === "forgot" && (
          <form
            className="stack"
            style={{ gap: 24 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) sendReset();
            }}
          >
            <div>
              <h1>{t("forgotTitle")}</h1>
              <p className="lead">{t("forgotSub")}</p>
            </div>
            <div className="field">
              <label htmlFor="email2">{t("email")}</label>
              <input id="email2" className="input" type="email" required autoComplete="email" placeholder={t("emailPlaceholder")} enterKeyHint="send" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {errorBox}
            <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ borderRadius: 10 }} disabled={busy}>
              {busy ? t("sending") : t("sendLink")}
            </button>
            <button type="button" className="btn-link" style={{ alignSelf: "center" }} onClick={() => { setError(null); setView("login"); }}>{t("back")}</button>
          </form>
        )}

        {view === "sent" && (
          <div className="stack" style={{ gap: 20, alignItems: "center", textAlign: "center" }}>
            <span className="ok-circle" style={{ width: 64, height: 64 }}><IconMail /></span>
            <h1 style={{ fontSize: 26 }}>{t("sentTitle")}</h1>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: "var(--ink-2)" }}>{t("sentSub")}</p>
            {demo && <Link href="/set-password?mode=reset" className="demo-link">{t("openLink")}</Link>}
            <button type="button" className="btn-link" onClick={() => setView("login")}>{t("back")}</button>
          </div>
        )}
      </div>
    </main>
  );
}
