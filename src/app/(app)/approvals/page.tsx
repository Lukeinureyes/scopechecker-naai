"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { KindChip } from "@/components/Chips";
import DecisionPanel from "@/components/DecisionPanel";
import { useFormat } from "@/lib/format";
import { useLookups, useStore } from "@/lib/store";

export default function ApprovalsPage() {
  const t = useTranslations("approvals");
  const td = useTranslations("decision");
  const f = useFormat();
  const { role, requests } = useStore();
  const { project } = useLookups();
  // Giữ lại trên màn những yêu cầu vừa quyết trong lần xem này, để thấy kết quả và bấm bước tiếp theo.
  const [shown] = useState(() => new Set(requests.filter((r) => r.status === "pending").map((r) => r.id)));
  const items = requests.filter((r) => shown.has(r.id) || r.status === "pending");
  const leader = role === "leader";

  return (
    <main className="container">
      <div>
        <h1 className="h1">{t("title")}</h1>
        <p className="sub">{leader ? t("introLeader") : t("introMember")}</p>
      </div>
      {!leader && <p className="note">{td("memberNote")}</p>}
      {items.length === 0 && (
        <div className="card" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
          <p style={{ fontSize: 17, fontWeight: 600 }}>{t("empty")}</p>
          <Link href="/pipeline" className="btn btn-primary">{t("toPipeline")}</Link>
        </div>
      )}
      {items.map((r) => {
        const p = project(r.projectId);
        return (
          <article key={r.id} className="card appr">
            <div className="left">
              <div className="row" style={{ gap: "8px 12px" }}>
                <KindChip kind={r.kind} long />
                {p && <Link href={`/projects/${p.id}`} style={{ fontSize: 15, fontWeight: 600 }}>{p.name}</Link>}
                <span className="hint">{td("sentBy", { name: r.sentBy, when: f.relative(r.daysAgo) })}</span>
              </div>
              <h2>{r.request}</h2>
              <blockquote className="quote">“{r.quote}”</blockquote>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span className="caps">{td("aiReason")}</span>
                <p style={{ fontSize: 15, lineHeight: 1.55 }}>{r.reason}</p>
              </div>
            </div>
            <DecisionPanel r={r} />
          </article>
        );
      })}
    </main>
  );
}
