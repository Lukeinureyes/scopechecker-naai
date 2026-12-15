"use client";

import { useTranslations } from "next-intl";
import { useFormat } from "@/lib/format";
import { useLookups, useStore } from "@/lib/store";
import { KINDS, type Kind, type Request } from "@/lib/types";
import { StatusChip } from "./Chips";

/** Khung bên phải của một yêu cầu ở màn Chờ duyệt: sửa nhãn/loại việc/giờ và quyết định */
export default function DecisionPanel({ r }: { r: Request }) {
  const t = useTranslations("decision");
  const tl = useTranslations("labels.long");
  const tc = useTranslations("common");
  const f = useFormat();
  const { role, user, workTypes, updateRequest } = useStore();
  const { workType, amountOf } = useLookups();
  const leader = role === "leader";
  const amt = amountOf(r);
  const decide = (status: Request["status"]) => updateRequest(r.id, { status, decidedBy: user.name });

  return (
    <div className="right">
      {leader ? (
        <div className="grid2">
          <div className="field small full" style={{ gap: 6 }}>
            <label htmlFor={`k-${r.id}`}>{t("label")}</label>
            <select id={`k-${r.id}`} className="select" style={{ height: 46, fontSize: 15 }} value={r.kind} onChange={(e) => updateRequest(r.id, { kind: e.target.value as Kind })}>
              {KINDS.map((k) => <option key={k} value={k}>{tl(k)}</option>)}
            </select>
          </div>
          <div className="field small" style={{ gap: 6 }}>
            <label htmlFor={`w-${r.id}`}>{t("workType")}</label>
            <select id={`w-${r.id}`} className="select" style={{ height: 46, fontSize: 15 }} value={r.typeId} onChange={(e) => updateRequest(r.id, { typeId: e.target.value })}>
              {workTypes.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="field small" style={{ gap: 6 }}>
            <label htmlFor={`h-${r.id}`}>{t("hours")}</label>
            <input id={`h-${r.id}`} className="input" style={{ height: 46, fontSize: 15, padding: "0 10px" }} type="number" min={0} step={0.5} value={r.hours}
              onChange={(e) => updateRequest(r.id, { hours: Math.max(0, Number(e.target.value) || 0) })} />
          </div>
        </div>
      ) : (
        <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "120px minmax(0,1fr)", gap: "8px 12px", fontSize: 15 }}>
          <dt className="muted">{t("workType")}</dt><dd style={{ margin: 0, fontWeight: 500 }}>{workType(r.typeId)?.name ?? "—"}</dd>
          <dt className="muted">{t("hours")}</dt><dd style={{ margin: 0, fontWeight: 500 }}>{f.hours(r.hours)}</dd>
        </dl>
      )}
      <div className="money-row">
        <span className="hint">{r.kind === "in" ? t("moneyFree") : t("moneyIfCharged")}</span>
        <b>{amt ? f.money(amt) : tc("free")}</b>
      </div>
      <StatusChip status={r.status} long large />
      {leader && (r.status === "pending" || r.status === "ask") && (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={() => decide("quoted")}>{t("quoted")}</button>
          <div className="two">
            <button type="button" className="btn btn-free" onClick={() => decide("free")}>{t("free")}</button>
            {r.status === "pending" && <button type="button" className="btn btn-secondary" style={{ whiteSpace: "normal" }} onClick={() => decide("ask")}>{t("ask")}</button>}
          </div>
        </div>
      )}
      {leader && r.status === "quoted" && (
        <div className="actions"><div className="two">
          <button type="button" className="btn btn-success" onClick={() => decide("accepted")}>{t("accept")}</button>
          <button type="button" className="btn btn-secondary" onClick={() => decide("rejected")}>{t("reject")}</button>
        </div></div>
      )}
      {r.status !== "pending" && r.status !== "quoted" && (
        <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
          <span className="hint">{t("decidedBy", { name: r.decidedBy ?? "—" })}</span>
          {leader && <button type="button" className="btn-link underline" style={{ fontSize: 14 }} onClick={() => updateRequest(r.id, { status: "pending", decidedBy: undefined })}>{t("undo")}</button>}
        </div>
      )}
    </div>
  );
}
