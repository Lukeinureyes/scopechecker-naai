"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { IconTrash } from "@/components/Icons";
import MemberName from "@/components/MemberName";
import SaveButton, { useSaveFlow } from "@/components/SaveButton";
import { useStore } from "@/lib/store";
import type { Member, Role, WorkType } from "@/lib/types";

export default function SettingsPage() {
  const t = useTranslations("settings");
  const tc = useTranslations("common");
  const { role, user, signedIn, members, setMembers, workTypes, setWorkTypes, resetDemo, addMember, workspaceName, isDemo, clients, projects } = useStore();
  const [resetState, setResetState] = useState<"idle" | "busy" | "done" | "fail">("idle");
  const [tab, setTab] = useState<"members" | "rates">("members");
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rates, setRates] = useState<(Omit<WorkType, "rate"> & { rate: string })[]>(() => workTypes.map((w) => ({ ...w, rate: String(w.rate) })));
  const [ratesDirty, setRatesDirty] = useState(false);
  const ratesSave = useSaveFlow(ratesDirty);

  if (role !== "leader") {
    return (
      <main className="container">
        <h1 className="h1">{t("title")}</h1>
        <div className="card" style={{ padding: 32, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
          <p style={{ fontSize: 17, fontWeight: 600 }}>{t("noAccess")}</p>
          <p style={{ fontSize: 15, color: "var(--ink-2)" }}>{t("noAccessSub")}</p>
          <Link href="/" className="btn btn-primary">{tc("toHome")}</Link>
        </div>
      </main>
    );
  }

  const patchMember = (id: string, p: Partial<Member>) => setMembers(members.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adding) return;
    const v = email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {
      setMsg({ ok: false, text: t("invalidEmail") });
      return;
    }
    setAdding(true);
    const res = await addMember(v);
    setAdding(false);
    setMsg({ ok: res === "added", text: t(`addResult.${res}`, { email: v }) });
    if (res === "added") setEmail("");
  };
  /** Mỗi người đang phụ trách bao nhiêu khách và dự án */
  const load = (id: string) => ({
    c: clients.filter((c) => c.assigneeId === id).length,
    p: projects.filter((p) => p.assigneeId === id).length,
  });
  const patchRate = (id: string, p: Partial<{ name: string; rate: string }>) => {
    setRatesDirty(true);
    setRates((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  };
  const saveRates = () => {
    const next = rates.filter((r) => r.name.trim()).map((r) => ({ id: r.id, name: r.name.trim(), rate: Math.max(0, Number(r.rate) || 0) }));
    ratesSave.run(async () => {
      const ok = await setWorkTypes(next);
      if (ok) setRatesDirty(false);
      return ok;
    });
  };
  const reset = async () => {
    if (!window.confirm(t("resetConfirm"))) return;
    setResetState("busy");
    const ok = await resetDemo();
    setResetState(ok ? "done" : "fail");
  };
  // Sau khi đặt lại, bảng đơn giá trên màn hình cũng về như ban đầu
  const [seenTypes, setSeenTypes] = useState(workTypes);
  if (seenTypes !== workTypes && resetState === "done") {
    setSeenTypes(workTypes);
    setRates(workTypes.map((w) => ({ ...w, rate: String(w.rate) })));
  }

  return (
    <main className="container">
      <h1 className="h1">{t("title")}</h1>
      <div className="tabs" role="tablist" aria-label={t("tabsLabel")}>
        <button type="button" role="tab" className="tab" aria-selected={tab === "members"} onClick={() => setTab("members")}>{t("tabMembers")}</button>
        <button type="button" role="tab" className="tab" aria-selected={tab === "rates"} onClick={() => setTab("rates")}>{t("tabRates")}</button>
      </div>

      {tab === "members" && (
        <div className="stack" style={{ gap: 20 }}>
          <form className="card stack" style={{ padding: "20px 24px", gap: 14 }} onSubmit={add}>
            <div className="stack" style={{ gap: 4 }}>
              <h2 style={{ fontSize: 19 }}>{t("addTitle")}</h2>
              {workspaceName && <p className="hint">{t("workspace", { name: workspaceName })}</p>}
            </div>
            <div className="row" style={{ alignItems: "flex-end" }}>
              <div className="field" style={{ flex: "999 1 280px", gap: 6 }}>
                <label htmlFor="inv">{t("email")}</label>
                <input id="inv" className="input" type="email" placeholder={t("emailPlaceholder")} value={email} onChange={(e) => { setEmail(e.target.value); setMsg(null); }} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ borderRadius: 10 }} disabled={adding}>{adding ? t("adding") : t("addButton")}</button>
            </div>
            {msg && <p className={msg.ok ? "toast" : "error"} role="status">{msg.text}</p>}
            <span className="hint">{t("addHint")}</span>
          </form>

          <div className="table-wrap" style={{ borderRadius: 16 }}>
            <table className="table" style={{ minWidth: 900 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "20%", padding: "14px 16px" }}>{t("colName")}</th>
                  <th scope="col" style={{ width: "22%", padding: "14px 16px" }}>{t("colEmail")}</th>
                  <th scope="col" style={{ width: "15%", padding: "14px 16px" }}>{t("role")}</th>
                  <th scope="col" style={{ width: "15%", padding: "14px 16px" }}>{t("colLoad")}</th>
                  <th scope="col" style={{ width: "14%", padding: "14px 16px" }}>{t("colStatus")}</th>
                  <th scope="col" style={{ width: "14%", padding: "14px 16px" }}>{t("colAction")}</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const self = m.email === user.email;
                  // Tài khoản dùng thử chỉ sửa được thành viên mẫu, không đụng tài khoản thật (kho dữ liệu cũng chặn)
                  const realAccount = isDemo && Boolean(m.userId);
                  const fixed = self || Boolean(m.protected) || realAccount;
                  const n = load(m.id);
                  return (
                    <tr key={m.id}>
                      <th scope="row" style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        {/* Trưởng nhóm đổi được tên mọi người, kể cả mình. Tài khoản dùng thử chỉ đổi tên thành viên mẫu.
                            Không đổi tên 2 tài khoản dùng thử: app tự đặt lại tên của chúng mỗi lần đăng nhập. */}
                        <MemberName m={m} canRename={!realAccount && !m.demo} />
                      </th>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle", color: "var(--ink-2)" }}>{m.email}</td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        {fixed ? <span style={{ fontWeight: 500 }}>{tc(m.role)}</span> : (
                          <select className="select sm" style={{ width: "auto" }} aria-label={t("roleOf", { name: m.name || m.email })} value={m.role} onChange={(e) => patchMember(m.id, { role: e.target.value as Role })}>
                            <option value="member">{tc("member")}</option>
                            <option value="leader">{tc("leader")}</option>
                          </select>
                        )}
                      </td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle", color: "var(--ink-2)", fontSize: 15 }}>{t("loadText", { c: n.c, p: n.p })}</td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle" }}><span className={`st s-${m.status}`}>{t(`st.${m.status}`)}</span></td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        {self ? <span className="hint">{t("you")}</span>
                          : m.demo ? <span className="hint">{t("demoAccount")}</span>
                          : m.protected ? <span className="hint">{t("mainAccount")}</span>
                          : realAccount ? <span className="hint">{t("realAccount")}</span>
                          : m.status === "active" ? <button type="button" className="btn-danger-outline" onClick={() => patchMember(m.id, { status: "locked" })}>{t("lock")}</button>
                          : m.status === "locked" ? <button type="button" className="btn btn-secondary btn-small" onClick={() => patchMember(m.id, { status: "active" })}>{t("unlock")}</button>
                          : <button type="button" className="btn btn-secondary btn-small" onClick={() => setMembers(members.filter((x) => x.id !== m.id))}>{t("cancel")}</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "members" && signedIn && (
        <section className="card stack" style={{ padding: "20px 24px", gap: 10, marginTop: 20 }}>
          <h2 style={{ fontSize: 19 }}>{t("resetTitle")}</h2>
          <p style={{ fontSize: 15, color: "var(--ink-2)" }}>{t("resetSub")}</p>
          <div className="row">
            <button type="button" className="btn btn-secondary" onClick={reset} disabled={resetState === "busy"}>
              {resetState === "busy" ? t("resetting") : t("resetButton")}
            </button>
            {resetState === "done" && <span role="status" style={{ fontSize: 15, fontWeight: 600, color: "#166534" }}>{t("resetDone")}</span>}
            {resetState === "fail" && <span role="alert" className="error">{t("resetFail")}</span>}
          </div>
        </section>
      )}

      {tab === "members" && (
        <section className="card stack" style={{ padding: "20px 24px", gap: 10, marginTop: 20 }}>
          <h2 style={{ fontSize: 19 }}>{t("evalTitle")}</h2>
          <p style={{ fontSize: 15, color: "var(--ink-2)" }}>{t("evalSub")}</p>
          <div className="row">
            <Link href="/eval" className="btn btn-secondary">{t("evalOpen")}</Link>
          </div>
        </section>
      )}

      {tab === "rates" && (
        <section className="card stack" style={{ padding: "20px 24px", maxWidth: 760 }}>
          <div>
            <h2 style={{ fontSize: 19 }}>{t("ratesTitle")}</h2>
            <p style={{ marginTop: 6, fontSize: 15, color: "var(--ink-2)" }}>{t("ratesSub")}</p>
          </div>
          <div className="table-wrap" style={{ borderRadius: 12 }}>
            <table className="table" style={{ minWidth: 520 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "50%" }}>{t("colType")}</th>
                  <th scope="col" style={{ width: "38%" }}>{t("colRate")}</th>
                  <th scope="col" style={{ width: "12%" }}><span className="sr-only">{t("del")}</span></th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => (
                  <tr key={r.id}>
                    <td><input className="input sm" aria-label={t("nameOf", { name: r.name })} value={r.name} onChange={(e) => patchRate(r.id, { name: e.target.value })} /></td>
                    <td>
                      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input className="input sm" style={{ flex: "1 1 auto", minWidth: 0 }} type="number" min={0} step={10000} aria-label={t("rateOf", { name: r.name })} value={r.rate} onChange={(e) => patchRate(r.id, { rate: e.target.value })} />
                        <span className="hint" style={{ whiteSpace: "nowrap" }}>{t("perHour")}</span>
                      </span>
                    </td>
                    <td><button type="button" className="btn-icon" aria-label={t("delOf", { name: r.name })} onClick={() => { setRatesDirty(true); setRates((rs) => rs.filter((x) => x.id !== r.id)); }}><IconTrash /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <button type="button" className="btn btn-secondary" style={{ fontSize: 15 }} onClick={() => { setRatesDirty(true); setRates((rs) => [...rs, { id: `w${Date.now()}`, name: "", rate: "" }]); }}>{t("addType")}</button>
            <div className="row">
              <SaveButton state={ratesSave.state} label={t("save")} type="button" onClick={saveRates} small={false} />
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
