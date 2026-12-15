"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { KindChip } from "@/components/Chips";
import { IconChat, IconCheck, IconSearch } from "@/components/Icons";
import { useFormat } from "@/lib/format";
import { SAMPLE_MESSAGE, fakeCheck } from "@/lib/mock-data";
import { useLookups, useStore } from "@/lib/store";
import { KINDS, type CheckResult } from "@/lib/types";

export default function CheckScreen() {
  const t = useTranslations("check");
  const tc = useTranslations("common");
  const f = useFormat();
  const params = useSearchParams();
  const { projects, user, addRequests } = useStore();
  const { project, workType, amountOf } = useLookups();
  const choices = projects.filter((p) => p.scopeStatus === "locked" && !p.done);
  const wanted = params.get("project");
  const [pid, setPid] = useState(choices.find((p) => p.id === wanted)?.id ?? choices[0]?.id ?? "");
  const [msg, setMsg] = useState(SAMPLE_MESSAGE);
  const [stage, setStage] = useState<"empty" | "checking" | "result" | "saved">("empty");
  const [results, setResults] = useState<CheckResult[]>([]);
  const [error, setError] = useState("");

  const run = () => {
    if (!msg.trim()) {
      setError(t("emptyMsg"));
      return;
    }
    setError("");
    setStage("checking");
    // Giả lập thời gian AI suy nghĩ. Bước 9 thay bằng AI thật.
    setTimeout(() => {
      setResults(fakeCheck(pid, msg, project(pid)));
      setStage("result");
    }, 700);
  };

  const save = () => {
    const stamp = Date.now();
    addRequests(
      results.map((r, i) => ({ ...r, id: `r${stamp}-${i}`, projectId: pid, status: "pending" as const, sentBy: user.name, daysAgo: 0 })),
    );
    setStage("saved");
  };

  const total = results.reduce((s, r) => s + amountOf(r), 0);

  return (
    <main className="container" style={{ gap: 24 }}>
      <div>
        <h1 className="h1">{t("title")}</h1>
        <p className="sub">{t("sub")}</p>
      </div>
      <div className="check-layout">
        <section className="card check-input" aria-label={t("inputLabel")}>
          <div className="field">
            <label htmlFor="proj">{t("project")}</label>
            <select id="proj" className="select" style={{ height: 50 }} value={pid} onChange={(e) => { setPid(e.target.value); setStage("empty"); }}>
              {choices.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <span className="hint" style={{ fontSize: 13 }}>{t("onlyLocked")}</span>
          </div>
          <div className="field">
            <label htmlFor="msg">{t("message")}</label>
            <textarea id="msg" className="textarea" rows={10} value={msg} onChange={(e) => setMsg(e.target.value)} />
            <span className="hint" style={{ fontSize: 13 }}>{t("msgHint")}</span>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="button" className="btn btn-primary btn-lg" style={{ minHeight: 54 }} onClick={run} disabled={stage === "checking" || !pid}>
            <IconSearch />{stage === "checking" ? t("checking") : stage === "empty" ? t("check") : t("recheck")}
          </button>
        </section>

        <section className="check-result" aria-label={t("resultLabel")} aria-live="polite">
          {(stage === "empty" || stage === "checking") && (
            <div className="empty-box">
              <IconChat size={40} color="#5B6170" />
              <p style={{ fontSize: 18, fontWeight: 600, color: "var(--ink)" }}>{stage === "checking" ? t("checking") : t("emptyTitle")}</p>
              <p style={{ maxWidth: 440, fontSize: 15 }}>{t("emptySub")}</p>
              <div className="row" style={{ justifyContent: "center", gap: 8, marginTop: 8 }}>
                {KINDS.map((k) => <KindChip key={k} kind={k} long icon={false} />)}
              </div>
            </div>
          )}

          {stage === "result" && (
            <div className="stack">
              <div className="row" style={{ alignItems: "baseline", justifyContent: "space-between", gap: "8px 16px" }}>
                <h2 style={{ fontSize: 22, lineHeight: 1.3 }}>{t("found", { n: results.length })}</h2>
                <span style={{ fontSize: 15, color: "var(--ink-2)" }}>{t("totalLabel")} <b style={{ color: "var(--ink)" }}>{f.money(total)}</b></span>
              </div>
              <div className="result-grid">
                {results.map((r, i) => {
                  const amt = amountOf(r);
                  const money = amt ? (r.kind === "unclear" ? t("ifCharged", { money: f.money(amt) }) : f.money(amt)) : tc("free");
                  return (
                    <article key={i} className="rcard">
                      <KindChip kind={r.kind} long />
                      <h3>{r.request}</h3>
                      <p className="reason">{r.reason}</p>
                      <dl className="dl">
                        <dt>{t("item")}</dt><dd>{r.item}</dd>
                        <dt>{t("workType")}</dt><dd>{workType(r.typeId)?.name ?? "—"}</dd>
                        <dt>{t("estimate")}</dt><dd style={{ fontWeight: 700 }}>{f.hours(r.hours)} · {money}</dd>
                      </dl>
                    </article>
                  );
                })}
              </div>
              <div className="card savebar" style={{ borderRadius: 14 }}>
                <span style={{ flex: "1 1 280px", fontSize: 15, color: "var(--ink-2)" }}>{t("saveHint")}</span>
                <button type="button" className="btn btn-primary btn-lg" onClick={save}>{t("save", { n: results.length })}</button>
              </div>
            </div>
          )}

          {stage === "saved" && (
            <div className="card done-box">
              <span className="ok-circle"><IconCheck size={34} color="#166534" /></span>
              <h2 style={{ fontSize: 24, lineHeight: 1.3 }}>{t("savedTitle", { n: results.length })}</h2>
              <p style={{ maxWidth: 460, color: "var(--ink-2)" }}>{t("savedSub")}</p>
              <div className="row" style={{ justifyContent: "center", marginTop: 8 }}>
                <Link href="/approvals" className="btn btn-primary btn-lg">{t("toApprovals")}</Link>
                <button type="button" className="btn btn-secondary btn-lg" style={{ fontWeight: 600, fontSize: 16 }} onClick={() => { setStage("empty"); setMsg(""); }}>{t("another")}</button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
