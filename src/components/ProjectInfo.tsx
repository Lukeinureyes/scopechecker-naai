"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useLookups, useStore } from "@/lib/store";
import type { Project } from "@/lib/types";

/**
 * Thông tin dự án và người phụ trách.
 * - Trưởng nhóm: giao người phụ trách dự án và khách hàng.
 * - Ai xem được dự án (trưởng nhóm, hoặc thành viên phụ trách) đều đổi được tên và đánh dấu đã xong.
 * Kho dữ liệu cũng kiểm tra lại các quyền này (supabase/setup.sql), không chỉ ẩn nút ở đây.
 */
export default function ProjectInfo({ p }: { p: Project }) {
  const t = useTranslations("projectInfo");
  const tc = useTranslations("common");
  const { role, members, meId, updateProject, updateClient } = useStore();
  const { client, memberName } = useLookups();
  const leader = role === "leader";
  const c = client(p.clientId);
  const [name, setName] = useState(p.name);
  const [saved, setSaved] = useState(false);
  const active = members.filter((m) => m.status === "active");

  const who = (id: string | null | undefined) => (!id ? tc("noAssigneeShort") : id === meId ? tc("you") : memberName(id) || tc("noAssigneeShort"));
  const pick = (id: string, value: string | null | undefined, onChange: (v: string | null) => void, label: string) =>
    leader ? (
      <select id={id} className="select sm" aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{tc("noAssigneeShort")}</option>
        {active.map((m) => <option key={m.id} value={m.id}>{m.name || m.email}{m.role === "leader" ? ` (${tc("leader")})` : ""}</option>)}
      </select>
    ) : (
      <b id={id}>{who(value)}</b>
    );

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === p.name) return;
    updateProject(p.id, { name: name.trim(), updatedDaysAgo: 0 });
    setSaved(true);
  };

  return (
    <section className="card info-card" aria-label={t("label")}>
      <div className="info-grid">
        <div className="field small">
          <label htmlFor="pi-owner">{t("projectAssignee")}</label>
          {pick("pi-owner", p.assigneeId, (v) => updateProject(p.id, { assigneeId: v }), t("projectAssignee"))}
        </div>
        {c && (
          <div className="field small">
            <label htmlFor="pi-cowner">{t("clientAssignee", { name: c.business || c.name })}</label>
            {pick("pi-cowner", c.assigneeId, (v) => updateClient(c.id, { assigneeId: v }), t("clientAssignee", { name: c.business || c.name }))}
            {leader && <span className="hint">{t("clientHint")}</span>}
          </div>
        )}
        <form className="field small" onSubmit={saveName}>
          <label htmlFor="pi-name">{t("name")}</label>
          <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
            <input id="pi-name" className="input sm" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
            <button type="submit" className="btn btn-secondary btn-small" disabled={!name.trim() || name.trim() === p.name}>{t("save")}</button>
          </div>
          {saved && <span className="hint" role="status">{t("saved")}</span>}
        </form>
        <div className="field small">
          <span className="label-like">{t("progress")}</span>
          <label className="check-line">
            <input type="checkbox" checked={p.done} onChange={(e) => updateProject(p.id, { done: e.target.checked, updatedDaysAgo: 0 })} />
            {t("done")}
          </label>
        </div>
      </div>
      {!leader && <p className="hint">{t("memberNote")}</p>}
    </section>
  );
}
