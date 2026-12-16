"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useLookups, useStore } from "@/lib/store";
import type { Project } from "@/lib/types";
import SaveButton, { useSaveFlow } from "./SaveButton";

/**
 * Thông tin dự án và người phụ trách.
 * - Trưởng nhóm: giao người phụ trách dự án và khách hàng.
 * - Ai xem được dự án (trưởng nhóm, hoặc thành viên phụ trách) đều đổi được tên và đánh dấu đã xong.
 * Người phụ trách dự án, người phụ trách khách, tên dự án và ô "Dự án đã xong" chỉ được lưu khi bấm "Lưu";
 * bấm "Hủy thay đổi" hoặc rời trang thì giữ nguyên như cũ.
 * Kho dữ liệu cũng kiểm tra lại các quyền này (supabase/setup.sql), không chỉ ẩn nút ở đây.
 */
export default function ProjectInfo({ p }: { p: Project }) {
  const t = useTranslations("projectInfo");
  const tc = useTranslations("common");
  const { role, members, meId, updateProject, updateClient } = useStore();
  const { client, memberName } = useLookups();
  const leader = role === "leader";
  const c = client(p.clientId);
  const active = members.filter((m) => m.status === "active");

  // Bản nháp: chỉ ghi vào kho dữ liệu khi bấm Lưu
  const [name, setName] = useState(p.name);
  const [owner, setOwner] = useState<string | null>(p.assigneeId ?? null);
  const [cOwner, setCOwner] = useState<string | null>(c?.assigneeId ?? null);
  const [done, setDone] = useState(p.done);
  const nameChanged = name.trim() !== p.name;
  const ownerChanged = leader && owner !== (p.assigneeId ?? null);
  const cOwnerChanged = leader && Boolean(c) && cOwner !== (c?.assigneeId ?? null);
  const doneChanged = done !== p.done;
  const dirty = Boolean(name.trim()) && (nameChanged || ownerChanged || cOwnerChanged || doneChanged);
  const anyChange = nameChanged || ownerChanged || cOwnerChanged || doneChanged;
  const flow = useSaveFlow(dirty);

  const who = (id: string | null | undefined) => (!id ? tc("noAssigneeShort") : id === meId ? tc("you") : memberName(id) || tc("noAssigneeShort"));
  const pick = (id: string, value: string | null, onChange: (v: string | null) => void, label: string, changed: boolean) =>
    leader ? (
      <select id={id} className={`select sm${changed ? " changed" : ""}`} aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{tc("noAssigneeShort")}</option>
        {active.map((m) => <option key={m.id} value={m.id}>{m.name || m.email}{m.role === "leader" ? ` (${tc("leader")})` : ""}</option>)}
      </select>
    ) : (
      <b id={id}>{who(value)}</b>
    );

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty || flow.state === "saving") return;
    const nextName = name.trim();
    setName(nextName);
    flow.run(async () => {
      const jobs: Promise<boolean>[] = [];
      const patch: Partial<Project> = {};
      if (nameChanged) { patch.name = nextName; patch.updatedDaysAgo = 0; }
      if (ownerChanged) patch.assigneeId = owner;
      if (doneChanged) { patch.done = done; patch.updatedDaysAgo = 0; }
      if (Object.keys(patch).length) jobs.push(updateProject(p.id, patch));
      if (cOwnerChanged && c) jobs.push(updateClient(c.id, { assigneeId: cOwner }));
      const results = await Promise.all(jobs);
      return results.every(Boolean);
    });
  };

  const discard = () => {
    setName(p.name);
    setOwner(p.assigneeId ?? null);
    setCOwner(c?.assigneeId ?? null);
    setDone(p.done);
  };

  return (
    <form className="card info-card" aria-label={t("label")} onSubmit={save}>
      <div className="info-grid">
        <div className="field small">
          <label htmlFor="pi-owner">{t("projectAssignee")}</label>
          {pick("pi-owner", owner, setOwner, t("projectAssignee"), ownerChanged)}
        </div>
        {c && (
          <div className="field small">
            <label htmlFor="pi-cowner">{t("clientAssignee", { name: c.business || c.name })}</label>
            {pick("pi-cowner", cOwner, setCOwner, t("clientAssignee", { name: c.business || c.name }), cOwnerChanged)}
            {leader && <span className="hint">{t("clientHint")}</span>}
          </div>
        )}
        <div className="field small">
          <label htmlFor="pi-name">{t("name")}</label>
          <input id="pi-name" className={`input sm${nameChanged ? " changed" : ""}`} value={name} onChange={(e) => setName(e.target.value)} />
          {!name.trim() && <span className="hint" role="alert" style={{ color: "#b91c1c" }}>{t("nameEmpty")}</span>}
        </div>
        <div className="field small">
          <span className="label-like">{t("progress")}</span>
          <label className={`check-line${doneChanged ? " changed-line" : ""}`}>
            <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
            {t("done")}
          </label>
        </div>
      </div>
      <div className="info-actions">
        {anyChange && flow.state !== "saving" && <span className="hint" role="status">{t("unsaved")}</span>}
        {anyChange && flow.state !== "saving" && (
          <button type="button" className="btn btn-secondary btn-small" onClick={discard}>{t("discard")}</button>
        )}
        <SaveButton state={flow.state} label={t("save")} />
      </div>
      {!leader && <p className="hint">{t("memberNote")}</p>}
    </form>
  );
}
