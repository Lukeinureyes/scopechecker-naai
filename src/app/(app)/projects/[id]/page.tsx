"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { KindChip, StatusChip } from "@/components/Chips";
import ProjectInfo from "@/components/ProjectInfo";
import { IconBack, IconLock } from "@/components/Icons";
import { useFormat } from "@/lib/format";
import { useLookups, useStore } from "@/lib/store";
import { KINDS, STATUSES, type Kind, type Status } from "@/lib/types";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations("project");
  const tc = useTranslations("common");
  const ts = useTranslations("status");
  const tl = useTranslations("labels.short");
  const f = useFormat();
  const { role, requests } = useStore();
  const { project, clientName, amountOf } = useLookups();
  const p = project(id);
  const [tab, setTab] = useState<"scope" | "log">(p?.scopeStatus === "locked" ? "scope" : "log");
  const [label, setLabel] = useState<"all" | Kind>("all");
  const [status, setStatus] = useState<"all" | Status>("all");

  if (!p) {
    return (
      <main className="container">
        <p>{tc("notFound")}</p>
        <Link href="/">{tc("toHome")}</Link>
      </main>
    );
  }

  const log = requests.filter((r) => r.projectId === p.id).sort((a, b) => a.daysAgo - b.daysAgo);
  const rows = log.filter((r) => (label === "all" || r.kind === label) && (status === "all" || r.status === status));
  const lock = p.history.filter((h) => h.kind === "lock").slice(-1)[0];
  const leader = role === "leader";

  return (
    <main className="container tight">
      <Link href="/" className="back-link"><IconBack />{tc("allProjects")}</Link>
      <div className="page-head" style={{ alignItems: "flex-start" }}>
        <div className="stack" style={{ gap: 8 }}>
          <h1 className="h1">{p.name}</h1>
          <p className="muted">{tc("client", { name: clientName(p) })}</p>
          {p.scopeStatus === "locked" && lock ? (
            <span className="locked-tag k-in"><IconLock />{t("lockedInfo", { at: lock.at.split(" ")[0], by: lock.by })}</span>
          ) : (
            <span className="locked-tag tag-draft">{t("draftInfo")}</span>
          )}
        </div>
        <div className="row">
          {leader && (
            <Link href={`/projects/${p.id}/scope`} className="btn btn-secondary">{p.scopeStatus === "locked" ? t("editScope") : t("draftScope")}</Link>
          )}
          {p.scopeStatus === "locked" && <Link href={`/check?project=${p.id}`} className="btn btn-primary">{t("check")}</Link>}
        </div>
      </div>

      <ProjectInfo key={p.id} p={p} />

      <div className="tabs" role="tablist" aria-label={t("tabsLabel")}>
        <button type="button" role="tab" className="tab" aria-selected={tab === "scope"} onClick={() => setTab("scope")}>{t("tabScope", { n: p.items.length })}</button>
        <button type="button" role="tab" className="tab" aria-selected={tab === "log"} onClick={() => setTab("log")}>{t("tabLog", { n: log.length })}</button>
      </div>

      {tab === "scope" && (
        p.items.length === 0 || p.scopeStatus !== "locked" ? (
          <p className="muted">{t("noScope")}</p>
        ) : (
          <ul style={{ margin: 0, padding: 0, listStyle: "none" }} className="stack">
            {p.items.map((s) => {
              const full = s.maxRev !== null && s.maxRev > 0 && s.usedRev >= s.maxRev;
              return (
                <li key={s.id} className="card scope-li" style={{ borderRadius: 14 }}>
                  <div className="l">
                    <h2 style={{ fontSize: 18, lineHeight: 1.35 }}>{s.name}</h2>
                    <p style={{ marginTop: 4, fontSize: 15, color: "var(--ink-2)" }}>{s.desc}</p>
                  </div>
                  <div className="r">
                    {s.maxRev === null ? (
                      <b style={{ fontSize: 15, fontWeight: 600, color: "var(--ink-2)" }}>{t("unlimited")}</b>
                    ) : s.maxRev === 0 ? (
                      <b style={{ fontSize: 15, fontWeight: 600, color: "var(--muted)" }}>{t("noRev")}</b>
                    ) : (
                      <>
                        <b style={{ fontSize: 15, fontWeight: 600, color: full ? "#6B21A8" : "var(--ink)" }}>
                          {t("used", { used: s.usedRev, max: s.maxRev })}{full ? t("full") : ""}
                        </b>
                        <span className={`bar ${full ? "full" : ""}`}><span style={{ width: `${Math.round((100 * Math.min(s.usedRev, s.maxRev)) / s.maxRev)}%` }} /></span>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}

      {tab === "log" && (
        <div className="stack">
          <div className="row" style={{ alignItems: "flex-end", gap: "12px 24px" }}>
            <div className="pillbar" role="group" aria-label={t("filterLabel")}>
              {(["all", ...KINDS] as const).map((k) => (
                <button key={k} type="button" className="pill" aria-pressed={label === k} onClick={() => setLabel(k)}>
                  {k === "all" ? t("all") : tl(k)}
                </button>
              ))}
            </div>
            <div className="field small" style={{ gap: 6 }}>
              <label htmlFor="st">{t("status")}</label>
              <select id="st" className="select sm" style={{ width: "auto" }} value={status} onChange={(e) => setStatus(e.target.value as "all" | Status)}>
                <option value="all">{t("allStatus")}</option>
                {STATUSES.map((s) => <option key={s} value={s}>{ts(s)}</option>)}
              </select>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 1080, fontSize: 14 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "8%" }}>{t("colDate")}</th>
                  <th scope="col" style={{ width: "22%" }}>{t("colMsg")}</th>
                  <th scope="col" style={{ width: "15%" }}>{t("colLabel")}</th>
                  <th scope="col" style={{ width: "23%" }}>{t("colReason")}</th>
                  <th scope="col" className="num" style={{ width: "11%" }}>{t("colEst")}</th>
                  <th scope="col" style={{ width: "12%" }}>{t("colStatus")}</th>
                  <th scope="col" style={{ width: "9%" }}>{t("colBy")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const amt = amountOf(r);
                  return (
                    <tr key={r.id}>
                      <td style={{ color: "var(--ink-2)" }}>{f.date(r.daysAgo)}</td>
                      <td>“{r.quote}”</td>
                      <td><KindChip kind={r.kind} size="sm" icon={false} /></td>
                      <td style={{ color: "var(--ink-2)" }}>{r.reason}</td>
                      <td className="num"><b style={{ display: "block" }}>{amt ? f.money(amt) : tc("free")}</b><span className="muted">{f.hours(r.hours)}</span></td>
                      <td><StatusChip status={r.status} /></td>
                      <td style={{ color: "var(--ink-2)" }}>{r.decidedBy ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && <p className="muted" style={{ padding: 24, textAlign: "center", fontSize: 15 }}>{t("empty")}</p>}
          </div>
        </div>
      )}
    </main>
  );
}
