"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { IconChat, IconPlus } from "@/components/Icons";
import { useFormat } from "@/lib/format";
import { useLookups, useStore } from "@/lib/store";

export default function HomePage() {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const f = useFormat();
  const { role, projects, requests, meId } = useStore();
  const { clientName, memberName, assigneeOf } = useLookups();
  const [tab, setTab] = useState<"active" | "done">("active");

  const pendingOf = (pid: string) => requests.filter((r) => r.projectId === pid && r.status === "pending").length;
  const totalPending = requests.filter((r) => r.status === "pending").length;
  const active = projects.filter((p) => !p.done);
  const done = projects.filter((p) => p.done);
  const list = (tab === "active" ? active : done).slice().sort((a, b) => a.updatedDaysAgo - b.updatedDaysAgo);
  const leader = role === "leader";

  return (
    <main className="container" style={{ gap: 24 }}>
      <div className="page-head">
        <div>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("sub", { n: active.length })}</p>
          {!leader && <p className="hint" style={{ marginTop: 6 }}>{t("memberScope")}</p>}
        </div>
        <div className="row">
          <Link href="/projects/new" className="btn btn-secondary btn-lg" style={{ fontWeight: 600, fontSize: 16 }}>
            <IconPlus />{t("newProject")}
          </Link>
          <Link href="/check" className="btn btn-primary btn-hero"><IconChat />{t("check")}</Link>
        </div>
      </div>

      {totalPending > 0 && (
        <Link href="/approvals" className="banner">
          <span className="n">{totalPending}</span>
          <span style={{ flex: "1 1 320px" }}>{leader ? t("bannerLeader", { n: totalPending }) : t("bannerMember", { n: totalPending })}</span>
          <b style={{ textDecoration: "underline" }}>{t("viewNow")}</b>
        </Link>
      )}

      <div className="tabs" role="tablist" aria-label={t("filterLabel")}>
        <button type="button" role="tab" className="tab" aria-selected={tab === "active"} onClick={() => setTab("active")}>{t("tabActive", { n: active.length })}</button>
        <button type="button" role="tab" className="tab" aria-selected={tab === "done"} onClick={() => setTab("done")}>{t("tabDone", { n: done.length })}</button>
      </div>

      {list.length === 0 ? (
        <p className="muted">{t("empty")}</p>
      ) : (
        <div className="grid-cards">
          {list.map((p) => {
            const n = pendingOf(p.id);
            const who = assigneeOf(p);
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="pcard">
                <div>
                  <h2>{p.name}</h2>
                  <p className="muted" style={{ marginTop: 4, fontSize: 15 }}>{tc("client", { name: clientName(p) })}</p>
                  <p className="muted" style={{ marginTop: 2, fontSize: 14 }}>
                    {who ? (who === meId ? tc("assigneeYou") : tc("assignee", { name: memberName(who) })) : tc("noAssignee")}
                  </p>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <span className={`tag ${p.scopeStatus === "locked" ? "tag-locked" : "tag-draft"}`}>{p.scopeStatus === "locked" ? t("locked") : t("draft")}</span>
                  <span className={`tag ${n > 0 ? "tag-pending" : "tag-none"}`}>{n > 0 ? t("pending", { n }) : t("none")}</span>
                </div>
                <p className="hint" style={{ marginTop: "auto" }}>{t("updated", { when: f.relative(p.updatedDaysAgo) })}</p>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
