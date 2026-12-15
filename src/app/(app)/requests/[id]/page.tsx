"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { KindChip, StatusChip } from "@/components/Chips";
import { IconBack } from "@/components/Icons";
import { useFormat } from "@/lib/format";
import { COLUMNS, colOf } from "@/lib/pipeline";
import { useLookups, useStore } from "@/lib/store";
import { KINDS, type Kind, type Status } from "@/lib/types";

/** Duyệt một yêu cầu – gọn cho điện thoại (mở từ Pipeline trên điện thoại) */
export default function RequestPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const t = useTranslations("request");
  const td = useTranslations("decision");
  const tl = useTranslations("labels.long");
  const tp = useTranslations("pipeline");
  const tc = useTranslations("common");
  const f = useFormat();
  const { role, user, requests, workTypes, updateRequest } = useStore();
  const { project, workType, amountOf } = useLookups();
  const [toast, setToast] = useState("");
  const r = requests.find((x) => x.id === id);

  if (!r) {
    return (
      <main className="container"><p>{t("notFound")}</p><Link href="/pipeline">{t("backBoard")}</Link></main>
    );
  }

  const leader = role === "leader";
  const pendings = requests.filter((x) => x.status === "pending");
  const pIdx = pendings.findIndex((x) => x.id === r.id);
  const nextP = pendings.find((x) => x.id !== r.id);
  const amt = amountOf(r);
  const decide = (status: Status) => {
    updateRequest(r.id, { status, decidedBy: user.name });
    setToast(t("moved", { col: tp(`col.${COLUMNS[colOf(status)].id}`) }));
  };

  return (
    <main className="req-page">
      <div className="req-top">
        <Link href={`/pipeline?col=${colOf(r.status)}`} className="btn-link" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 15, textDecoration: "none" }}>
          <IconBack />{t("backBoard")}
        </Link>
        <span style={{ paddingRight: 8, fontSize: 14, color: "var(--ink-2)" }}>
          {pIdx >= 0 ? t("posPending", { i: pIdx + 1, n: pendings.length }) : <StatusChip status={r.status} />}
        </span>
      </div>
      <div className="req-body">
        <div className="row" style={{ gap: 8 }}>
          <KindChip kind={r.kind} long size="sm" icon={false} />
          <StatusChip status={r.status} />
        </div>
        <div>
          <p className="hint">{project(r.projectId)?.name} · {td("sentBy", { name: r.sentBy, when: f.relative(r.daysAgo) })}</p>
          <h1>{r.request}</h1>
        </div>
        <blockquote className="quote" style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 12, padding: "12px 14px" }}>“{r.quote}”</blockquote>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="caps">{td("aiReason")}</span>
          <p style={{ fontSize: 15, lineHeight: 1.55 }}>{r.reason}</p>
        </div>
        <div className="card stack" style={{ padding: 14, gap: 12, borderRadius: 12 }}>
          {leader ? (
            <>
              <div className="field small" style={{ gap: 6 }}>
                <label htmlFor="m-kind">{td("label")}</label>
                <select id="m-kind" className="select" value={r.kind} onChange={(e) => updateRequest(r.id, { kind: e.target.value as Kind })}>
                  {KINDS.map((k) => <option key={k} value={k}>{tl(k)}</option>)}
                </select>
              </div>
              <div className="field small" style={{ gap: 6 }}>
                <label htmlFor="m-type">{td("workType")}</label>
                <select id="m-type" className="select" value={r.typeId} onChange={(e) => updateRequest(r.id, { typeId: e.target.value })}>
                  {workTypes.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span id="m-hours" style={{ fontSize: 14, fontWeight: 600 }}>{td("hours")}</span>
                <div className="stepper" role="group" aria-labelledby="m-hours">
                  <button type="button" aria-label={td("less")} onClick={() => updateRequest(r.id, { hours: Math.max(0, r.hours - 0.5) })}>−</button>
                  <b>{f.hours(r.hours)}</b>
                  <button type="button" aria-label={td("more")} onClick={() => updateRequest(r.id, { hours: r.hours + 0.5 })}>+</button>
                </div>
              </div>
            </>
          ) : (
            <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "100px minmax(0,1fr)", gap: "8px 12px", fontSize: 15 }}>
              <dt className="muted">{td("workType")}</dt><dd style={{ margin: 0, fontWeight: 500 }}>{workType(r.typeId)?.name ?? "—"}</dd>
              <dt className="muted">{td("hours")}</dt><dd style={{ margin: 0, fontWeight: 500 }}>{f.hours(r.hours)}</dd>
            </dl>
          )}
          <div className="money-row" style={{ borderTopColor: "var(--line-soft)" }}>
            <span className="hint">{r.kind === "in" ? td("moneyFree") : td("moneyIfCharged")}</span>
            <b>{amt ? f.money(amt) : tc("free")}</b>
          </div>
        </div>
        {toast && <p className="toast" role="status">{toast}</p>}
        {!leader && <p className="note">{td("memberNote")}</p>}
      </div>

      {leader && (
        <div className="req-foot">
          {(r.status === "pending" || r.status === "ask") && (
            <>
              <button type="button" className="btn btn-primary btn-lg" style={{ minHeight: 50 }} onClick={() => decide("quoted")}>{td("quoted")}</button>
              <div className="actions"><div className="two">
                <button type="button" className="btn btn-free" style={{ minHeight: 48 }} onClick={() => decide("free")}>{td("free")}</button>
                {r.status === "pending" && <button type="button" className="btn btn-secondary" style={{ minHeight: 48, whiteSpace: "normal" }} onClick={() => decide("ask")}>{td("ask")}</button>}
              </div></div>
            </>
          )}
          {r.status === "quoted" && (
            <div className="actions"><div className="two">
              <button type="button" className="btn btn-success" style={{ minHeight: 50 }} onClick={() => decide("accepted")}>{td("accept")}</button>
              <button type="button" className="btn btn-secondary" style={{ minHeight: 50 }} onClick={() => decide("rejected")}>{td("reject")}</button>
            </div></div>
          )}
          {(r.status === "accepted" || r.status === "free" || r.status === "rejected") && (
            <>
              {nextP && <button type="button" className="btn btn-primary" style={{ minHeight: 50 }} onClick={() => { setToast(""); router.push(`/requests/${nextP.id}`); }}>{t("nextPending")}</button>}
              <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
                <span className="hint">{td("decidedBy", { name: r.decidedBy ?? "—" })}</span>
                <button type="button" className="btn-link underline" style={{ fontSize: 15 }} onClick={() => { updateRequest(r.id, { status: "pending", decidedBy: undefined }); setToast(""); }}>{td("undo")}</button>
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}
