"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useTransition } from "react";
import { useStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import { IconLogo } from "./Icons";

/** Nút VI / EN: lưu lựa chọn vào cookie để lần sau mở app vẫn nhớ */
export function LangSwitch() {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [, start] = useTransition();
  const pick = (l: "vi" | "en") => {
    if (l === locale) return;
    document.cookie = `sc_lang=${l}; path=/; max-age=31536000; samesite=lax`;
    start(() => router.refresh());
  };
  return (
    <div className="seg" role="group" aria-label={t("langLabel")}>
      <button type="button" aria-pressed={locale === "vi"} onClick={() => pick("vi")}>VI</button>
      <button type="button" aria-pressed={locale === "en"} onClick={() => pick("en")}>EN</button>
    </div>
  );
}

export default function TopBar({ minimal = false }: { minimal?: boolean }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { role, setRole, user, signedIn, requests, resetDemo } = useStore();
  const router = useRouter();
  const logout = async () => {
    if (signedIn) await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  };
  const pending = requests.filter((r) => r.status === "pending").length;

  const items = [
    { id: "home", href: "/", match: (p: string) => p === "/" || p.startsWith("/projects") },
    { id: "check", href: "/check", match: (p: string) => p.startsWith("/check") },
    { id: "approvals", href: "/approvals", match: (p: string) => p.startsWith("/approvals"), badge: pending },
    { id: "pipeline", href: "/pipeline", match: (p: string) => p.startsWith("/pipeline") || p.startsWith("/requests") },
    { id: "assistant", href: "/assistant", match: (p: string) => p.startsWith("/assistant") },
    { id: "settings", href: "/settings", match: (p: string) => p.startsWith("/settings") || p.startsWith("/eval") },
  ].filter((n) => role === "leader" || n.id !== "settings");

  // Trên điện thoại menu cuộn ngang: tự cuộn để mục đang mở luôn nhìn thấy được
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const cur = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !cur || nav.scrollWidth <= nav.clientWidth) return;
    const left = cur.offsetLeft - nav.offsetLeft;
    if (left < nav.scrollLeft || left + cur.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollLeft = left - (nav.clientWidth - cur.offsetWidth) / 2;
    }
  }, [pathname]);

  return (
    <>
      {!minimal && !signedIn && (
        <div className="demo-strip">
          <div className="inner" role="group" aria-label={t("common.demo")}>
            <span className="lbl">{t("common.demo")}</span>
            <div className="seg bare">
              <button type="button" aria-pressed={role === "leader"} onClick={() => setRole("leader")}>{t("common.leader")}</button>
              <button type="button" aria-pressed={role === "member"} onClick={() => setRole("member")}>{t("common.member")}</button>
            </div>
            <span className="note2">{t("common.demoNote")}</span>
            <button type="button" className="reset" onClick={() => void resetDemo()}>{t("common.resetDemo")}</button>
          </div>
        </div>
      )}
      <header className="topbar">
        <div className="inner">
          <Link href={minimal ? "/login" : "/"} className="brand">
            <span className="logo"><IconLogo /></span>
            {t("common.appName")}
          </Link>
          {!minimal && (
            <nav ref={navRef} className="nav noscroll" aria-label={t("common.navLabel")}>
              {items.map((n) => (
                <Link key={n.id} href={n.href} aria-current={n.match(pathname) ? "page" : undefined}>
                  {t(`nav.${n.id}`)}
                  {!!n.badge && <span className="badge">{n.badge}</span>}
                </Link>
              ))}
            </nav>
          )}
          <div className="right">
            <LangSwitch />
            {!minimal && (
              <div className="user">
                <span className="avatar" aria-hidden="true">{user.initials}</span>
                <span className="who">
                  <b>{user.name}</b>
                  <span>{t(`common.${role}`)}</span>
                </span>
                <button type="button" className="logout" onClick={logout}>{t("common.logout")}</button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
