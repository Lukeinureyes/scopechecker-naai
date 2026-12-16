"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { KindChip } from "@/components/Chips";
import { IconChat, IconCheck, IconSearch } from "@/components/Icons";
import { useFormat } from "@/lib/format";
import { SAMPLE_MESSAGE } from "@/lib/mock-data";
import type { StepSummary } from "@/lib/ai/check";
import { checkMessage } from "./actions";
import { useLookups, useStore } from "@/lib/store";
import { KINDS, type CheckResult } from "@/lib/types";

export default function CheckScreen() {
  const t = useTranslations("check");
  const tc = useTranslations("common");
  const f = useFormat();
  const params = useSearchParams();
  const { projects, user, addRequests } = useStore();
  const { workType, amountOf } = useLookups();
  const choices = projects.filter((p) => p.scopeStatus === "locked" && !p.done);
  const wanted = params.get("project");
  const [pid, setPid] = useState(choices.find((p) => p.id === wanted)?.id ?? choices[0]?.id ?? "");
  const [msg, setMsg] = useState(SAMPLE_MESSAGE);
  const [stage, setStage] = useState<"empty" | "checking" | "result" | "saved">("empty");
  const [results, setResults] = useState<CheckResult[]>([]);
  const [error, setError] = useState("");
  const [errRef, setErrRef] = useState("");
  const [steps, setSteps] = useState<StepSummary[]>([]);
  const [calls, setCalls] = useState(0);
  const [checkId, setCheckId] = useState<string | undefined>();

  const run = async () => {
    if (!msg.trim()) {
      setError(t("emptyMsg"));
      setErrRef("");
      return;
    }
    const prev = stage;
    setError("");
    setErrRef("");
    setStage("checking");
    let res: Awaited<ReturnType<typeof checkMessage>>;
    try {
      res = await checkMessage(pid, msg);
    } catch {
      res = { ok: false, error: "generic" };
    }
    if (!res.ok) {
      setError(t(`ai.${res.error}`));
      setErrRef(res.ref ?? "");
      setStage(prev === "result" ? "result" : "empty");
      return;
    }
    setResults(res.results);
    setSteps(res.steps);
    setCalls(res.calls);
    setCheckId(res.checkId);
    setStage("result");
  };

  const save = () => {
    const stamp = Date.now();
    addRequests(
      results.map((r, i) => ({ ...r, id: `r${stamp}-${i}`, projectId: pid, status: "pending" as const, sentBy: user.name, daysAgo: 0, ...(checkId ? { checkId } : {}) })),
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
          {error && errRef && <span className="hint">{t("aiRef", { ref: errRef })}</span>}
          <button type="button" className="btn btn-primary btn-lg" style={{ minHeight: 54 }} onClick={run} disabled={stage === "checking" || !pid}>
            <IconSearch />{stage === "checking" ? t("checking") : stage === "empty" ? t("check") : t("recheck")}
          </button>
        </section>

        <section className="check-result" aria-label={t("resultLabel")} aria-live="polite">
          {(stage === "empty" || stage === "checking") && (
            <div className="empty-box">
              <IconChat size={40} color="#5B6170" />
              <p style={{ fontSize: 18, fontWeight: 600, color: "var(--ink)" }}>{stage === "checking" ? t("agentWorking") : t("emptyTitle")}</p>
              <p style={{ maxWidth: 440, fontSize: 15 }} role={stage === "checking" ? "status" : undefined}>{stage === "checking" ? t("agentHint") : t("emptySub")}</p>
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
              {steps.length > 0 && (
                <section className="card agent-steps" aria-label={t("steps.title")}>
                  <h3>{t("steps.title")}{calls > 0 && <span className="hint"> · {t("calls", { n: calls })}</span>}</h3>
                  <ol>
                    {steps.map((s, i) => (
                      <li key={i}>
                        <span className="num" aria-hidden="true">{i + 1}</span>
                        <span>
                          {["get_locked_scope", "get_rates", "find_past_requests", "submit_results"].includes(s.tool)
                            ? t(`steps.${s.tool}`, { n: s.n })
                            : t("steps.other", { name: s.tool })}
                          {s.keyword && <span className="hint"> {t("steps.keyword", { keyword: s.keyword })}</span>}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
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
