"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { extractScope } from "@/app/(app)/projects/actions";
import { useFormat } from "@/lib/format";
import { useLookups, useStore } from "@/lib/store";
import type { Project, ScopeItem } from "@/lib/types";
import { IconBack, IconLock, IconSplit, IconTrash } from "./Icons";

type Row = { key: string; name: string; desc: string; rev: string };
const toRows = (items: ScopeItem[]): Row[] =>
  items.map((i) => ({ key: i.id, name: i.name, desc: i.desc, rev: i.maxRev === null ? "" : String(i.maxRev) }));

/** Soạn và chốt phạm vi. Không truyền projectId = tạo dự án mới. */
export default function ScopeEditor({ projectId }: { projectId?: string }) {
  const t = useTranslations("scope");
  const tc = useTranslations("common");
  const f = useFormat();
  const router = useRouter();
  const { role, user, updateProject, addProject, ensureClient, meId, clients } = useStore();
  const { project, clientName } = useLookups();
  const existing = projectId ? project(projectId) : undefined;

  const [stage, setStage] = useState<"paste" | "table" | "locked">(existing?.scopeStatus === "locked" ? "locked" : "paste");
  const [name, setName] = useState(existing?.name ?? "");
  const [client, setClient] = useState(existing ? clientName(existing) : "");
  const [raw, setRaw] = useState(existing?.rawText ?? "");
  const [rows, setRows] = useState<Row[]>(existing ? toRows(existing.items) : []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [canManual, setCanManual] = useState(false);
  const [errRef, setErrRef] = useState("");
  const [savedId, setSavedId] = useState(existing?.id);

  if (projectId && !existing) {
    return (
      <main className="container"><p>{tc("notFound")}</p><Link href="/">{tc("toHome")}</Link></main>
    );
  }

  const current = savedId ? project(savedId) : undefined;
  const history = current?.history ?? [];
  const lastLock = history.filter((h) => h.kind === "lock").slice(-1)[0];
  const stageIdx = stage === "paste" ? 0 : stage === "table" ? 1 : 2;

  const extract = async () => {
    if (!name.trim() || !client.trim() || !raw.trim()) {
      setError(t("needName"));
      setCanManual(false);
      return;
    }
    setError("");
    setErrRef("");
    setCanManual(false);
    setBusy(true);
    let res: Awaited<ReturnType<typeof extractScope>>;
    try {
      res = await extractScope(raw);
    } catch {
      res = { ok: false, error: "generic" };
    }
    setBusy(false);
    if (!res.ok) {
      setError(t(`ai.${res.error}`));
      setErrRef(res.ref ?? "");
      setCanManual(res.error !== "noAccess");
      return;
    }
    const stamp = Date.now();
    setRows(res.items.map((r, i) => ({ key: `n${i}-${stamp}`, name: r.name, desc: r.desc, rev: r.maxRev === null ? "" : String(r.maxRev) })));
    setStage("table");
  };

  /** Không dùng được AI (hết lượt, lỗi...): tự gõ hạng mục vào bảng */
  const manual = () => {
    setError("");
    setCanManual(false);
    setRows((rs) => (rs.length ? rs : [{ key: `n0-${Date.now()}`, name: "", desc: "", rev: "" }]));
    setStage("table");
  };

  const setRow = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const lock = () => {
    const at = f.now();
    const old = current?.items ?? [];
    const items: ScopeItem[] = rows
      .filter((r) => r.name.trim())
      .map((r, i) => ({
        id: `i${i + 1}`,
        name: r.name.trim(),
        desc: r.desc.trim(),
        maxRev: r.rev === "" ? null : Math.max(0, Number(r.rev) || 0),
        usedRev: old.find((o) => o.name === r.name.trim())?.usedRev ?? 0,
      }));
    const ev = { kind: "lock" as const, at, by: user.name };
    if (current) {
      updateProject(current.id, { name: name.trim() || current.name, items, scopeStatus: "locked", history: [...current.history, ev], updatedDaysAgo: 0 });
    } else {
      const id = `p${Date.now()}`;
      const clientId = ensureClient(client);
      const p: Project = { id, name: name.trim(), clientId, scopeStatus: "locked", done: false, updatedDaysAgo: 0, items, history: [ev], assigneeId: meId };
      addProject(p);
      setSavedId(id);
    }
    setStage("locked");
  };

  const unlock = () => {
    if (!current) return;
    updateProject(current.id, { scopeStatus: "draft", history: [...current.history, { kind: "unlock", at: f.now(), by: user.name }] });
    setStage("table");
  };

  const revText = (rev: string) => (rev === "" ? t("revInf") : rev === "0" ? t("revZero") : t("revN", { n: rev }));

  return (
    <main className="container tight">
      <Link href={current ? `/projects/${current.id}` : "/"} className="back-link"><IconBack />{current ? current.name : tc("allProjects")}</Link>
      <div>
        <h1 className="h1">{existing ? t("title") : t("titleNew")}</h1>
        {existing && <p className="sub">{existing.name} · {tc("client", { name: clientName(existing) })}</p>}
      </div>

      {role !== "leader" ? (
        <p className="note" style={{ fontSize: 16 }}>{t("memberNote")}</p>
      ) : (
        <>
          <ol className="steps" aria-label={t("stepsLabel")}>
            {[t("s1"), t("s2"), t("s3")].map((label, i) => {
              const done = i < stageIdx || stage === "locked";
              const cur = i === stageIdx && stage !== "locked";
              return (
                <li key={label} className={`${done ? "done on" : ""} ${cur ? "cur on" : ""}`} aria-current={cur ? "step" : undefined}>
                  <span className="dot">{done ? "✓" : i + 1}</span>{label}
                </li>
              );
            })}
          </ol>

          {stage === "paste" && (
            <section className="card stack" style={{ padding: 24, gap: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                <div className="field">
                  <label htmlFor="pn">{t("projectName")}</label>
                  <input id="pn" className="input" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="cn">{t("clientName")}</label>
                  <input id="cn" className="input" list="client-list" value={client} onChange={(e) => setClient(e.target.value)} disabled={!!existing} />
                  <datalist id="client-list">
                    {clients.map((c) => <option key={c.id} value={c.name}>{c.business}</option>)}
                  </datalist>
                </div>
              </div>
              <div className="field">
                <label htmlFor="raw">{t("rawLabel")}</label>
                <textarea id="raw" className="textarea" rows={9} value={raw} placeholder={t("rawPlaceholder")} onChange={(e) => setRaw(e.target.value)} style={{ fontSize: 15, lineHeight: 1.55 }} />
                <span className="hint">{t("rawHint")}</span>
              </div>
              {error && <p className="error" role="alert">{error}</p>}
              {error && errRef && <span className="hint">{t("aiRef", { ref: errRef })}</span>}
              <div className="row">
                <button type="button" className="btn btn-primary btn-lg" onClick={extract} disabled={busy} aria-busy={busy}><IconSplit />{busy ? t("extracting") : t("extract")}</button>
                {canManual && <button type="button" className="btn btn-secondary" onClick={manual}>{t("manual")}</button>}
              </div>
              {busy && <span className="hint" role="status">{t("extractingHint")}</span>}
            </section>
          )}

          {stage === "table" && (
            <section className="card stack" style={{ padding: 24 }}>
              <p className="note-warn">{t("tableNote", { n: rows.length })}</p>
              <div className="table-wrap" style={{ borderRadius: 12 }}>
                <table className="table" style={{ minWidth: 860 }}>
                  <thead>
                    <tr>
                      <th scope="col" style={{ width: "5%" }}>#</th>
                      <th scope="col" style={{ width: "28%" }}>{t("colName")}</th>
                      <th scope="col" style={{ width: "42%" }}>{t("colDesc")}</th>
                      <th scope="col" style={{ width: "15%" }}>{t("colRev")}</th>
                      <th scope="col" style={{ width: "10%" }}><span className="sr-only">{t("colDel")}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => {
                      const n = i + 1;
                      return (
                        <tr key={r.key}>
                          <td className="muted"><span style={{ display: "block", paddingTop: 10 }}>{n}</span></td>
                          <td><input className="input sm" aria-label={t("rowName", { n })} value={r.name} onChange={(e) => setRow(r.key, { name: e.target.value })} /></td>
                          <td><input className="input sm" aria-label={t("rowDesc", { n })} value={r.desc} onChange={(e) => setRow(r.key, { desc: e.target.value })} /></td>
                          <td><input className="input sm" type="number" min={0} placeholder="∞" aria-label={t("rowRev", { n })} value={r.rev} onChange={(e) => setRow(r.key, { rev: e.target.value })} /></td>
                          <td><button type="button" className="btn-icon" aria-label={t("rowDel", { n })} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}><IconTrash /></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <span className="hint">{t("revHint")}</span>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <div className="row">
                  <button type="button" className="btn btn-secondary" style={{ fontSize: 15 }} onClick={() => setRows((rs) => [...rs, { key: `n${Date.now()}`, name: "", desc: "", rev: "" }])}>{t("addRow")}</button>
                  {!current?.history.length && <button type="button" className="btn-link" style={{ fontSize: 15 }} onClick={() => setStage("paste")}>{t("repaste")}</button>}
                </div>
                <button type="button" className="btn btn-success btn-lg" onClick={lock} disabled={rows.every((r) => !r.name.trim())}><IconLock size={18} />{t("lock")}</button>
              </div>
            </section>
          )}

          {stage === "locked" && current && (
            <section className="card stack" style={{ padding: 24 }}>
              <div className="lockbar">
                <span className="row" style={{ gap: 10, fontWeight: 600 }}><IconLock size={20} />{t("lockedText", { at: lastLock?.at ?? "", by: lastLock?.by ?? "" })}</span>
                <button type="button" className="unlock-btn" onClick={unlock}>{t("unlock")}</button>
              </div>
              <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
                {current.items.map((it, i) => (
                  <li key={it.id} style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "14px 4px", borderBottom: "1px solid var(--line-soft)" }}>
                    <span style={{ flex: "999 1 420px", minWidth: 0 }}>
                      <b style={{ display: "block", fontWeight: 600 }}>{i + 1}. {it.name}</b>
                      <span style={{ display: "block", marginTop: 2, fontSize: 15, color: "var(--ink-2)" }}>{it.desc}</span>
                    </span>
                    <span style={{ flex: "1 1 180px", fontSize: 15, fontWeight: 600, color: "var(--ink-2)" }}>{revText(it.maxRev === null ? "" : String(it.maxRev))}</span>
                  </li>
                ))}
              </ol>
              <button type="button" className="btn btn-primary" style={{ alignSelf: "flex-start" }} onClick={() => router.push(`/projects/${current.id}`)}>{t("toProject")}</button>
            </section>
          )}

          {history.length > 0 && (
            <section className="stack" style={{ gap: 8 }}>
              <h2 style={{ fontSize: 17 }}>{t("history")}</h2>
              <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 6 }}>
                {history.slice().reverse().map((h, i) => (
                  <li key={i} style={{ display: "flex", gap: 10, fontSize: 15, color: "var(--ink-2)" }}>
                    <b style={{ color: "var(--ink)", fontWeight: 600 }}>{h.at}</b>
                    {h.kind === "lock" ? t("hLock", { by: h.by }) : t("hUnlock", { by: h.by })}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
