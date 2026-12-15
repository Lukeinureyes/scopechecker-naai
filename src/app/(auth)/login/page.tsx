"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { IconMail } from "@/components/Icons";

// Bản thử: chưa kiểm tra mật khẩu thật (bước 3 mới nối Supabase). Bấm Đăng nhập hoặc Enter là vào.
export default function LoginPage() {
  const t = useTranslations("login");
  const router = useRouter();
  const [view, setView] = useState<"login" | "forgot" | "sent">("login");
  const [showPw, setShowPw] = useState(false);

  return (
    <main className="auth-main">
      <div className="auth-card">
        {view === "login" && (
          <form
            className="stack"
            style={{ gap: 24 }}
            onSubmit={(e) => {
              e.preventDefault();
              router.push("/");
            }}
          >
            <div>
              <h1>{t("title")}</h1>
              <p className="lead">{t("sub")}</p>
            </div>
            <div className="field">
              <label htmlFor="email">{t("email")}</label>
              <input id="email" className="input" type="email" autoComplete="email" placeholder={t("emailPlaceholder")} enterKeyHint="next" />
            </div>
            <div className="field">
              <label htmlFor="pw">{t("password")}</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input id="pw" className="input" style={{ flex: "1 1 auto", minWidth: 0 }} type={showPw ? "text" : "password"} autoComplete="current-password" enterKeyHint="go" />
                <button type="button" className="btn btn-secondary" style={{ borderRadius: 10, padding: "0 14px", fontSize: 15 }} onClick={() => setShowPw(!showPw)}>
                  {showPw ? t("hide") : t("show")}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ borderRadius: 10 }}>{t("submit")}</button>
            <button type="button" className="btn-link underline" style={{ alignSelf: "center" }} onClick={() => setView("forgot")}>{t("forgot")}</button>
            <p className="muted" style={{ paddingTop: 20, borderTop: "1px solid var(--line)", fontSize: 15, textAlign: "center" }}>{t("noSignup")}</p>
          </form>
        )}

        {view === "forgot" && (
          <form
            className="stack"
            style={{ gap: 24 }}
            onSubmit={(e) => {
              e.preventDefault();
              setView("sent");
            }}
          >
            <div>
              <h1>{t("forgotTitle")}</h1>
              <p className="lead">{t("forgotSub")}</p>
            </div>
            <div className="field">
              <label htmlFor="email2">{t("email")}</label>
              <input id="email2" className="input" type="email" autoComplete="email" placeholder={t("emailPlaceholder")} enterKeyHint="send" autoFocus />
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ borderRadius: 10 }}>{t("sendLink")}</button>
            <button type="button" className="btn-link" style={{ alignSelf: "center" }} onClick={() => setView("login")}>{t("back")}</button>
          </form>
        )}

        {view === "sent" && (
          <div className="stack" style={{ gap: 20, alignItems: "center", textAlign: "center" }}>
            <span className="ok-circle" style={{ width: 64, height: 64 }}><IconMail /></span>
            <h1 style={{ fontSize: 26 }}>{t("sentTitle")}</h1>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: "var(--ink-2)" }}>{t("sentSub")}</p>
            <Link href="/set-password?mode=reset" className="demo-link">{t("openLink")}</Link>
            <button type="button" className="btn-link" onClick={() => setView("login")}>{t("back")}</button>
          </div>
        )}
      </div>
    </main>
  );
}
