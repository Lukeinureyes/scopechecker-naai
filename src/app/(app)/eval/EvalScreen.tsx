"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { KindChip } from "@/components/Chips";
import { EVAL_CASES, EVAL_TOTAL, scoreCase } from "@/lib/ai/eval-cases";
import { projects } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { type EvalAnswer, runEvalCase } from "./actions";

type Saved = { answers: EvalAnswer[]; calls: number; at: string };
type Results = Record<string, Saved>;

/** Nghỉ giữa hai tin để không vượt 5 lượt AI mỗi phút (mỗi tin khoảng 2 lượt) */
const GAP_SECONDS = 30;

export default function EvalScreen({ model, level }: { model: string; level: string }) {
  const t = useTranslations("eval");
  const locale = useLocale();
  const { role } = useStore();
  // Kết quả lưu riêng theo model và mức suy nghĩ, trên trình duyệt này
  const storageKey = `sc_eval_v1:${model}:${level}`;
  const [results, setResults] = useState<Results>({});
  const [loaded, setLoaded] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [note, setNote] = useState<{ text: string; ref?: string; error: boolean } | null>(null);
  const stopRef = useRef(false);
  const busy = running !== null || wait > 0;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setResults(JSON.parse(raw) as Results);
    } catch {
      /* bỏ qua dữ liệu hỏng */
    }
    setLoaded(true);
  }, [storageKey]);

  const save = (next: Results) => {
    setResults(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* trình duyệt không cho lưu: vẫn hiện kết quả trong phiên này */
    }
  };

  if (role !== "leader") {
    return (
      <main className="container">
        <h1 className="h1">{t("title")}</h1>
        <div className="card" style={{ padding: 32, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
          <p style={{ fontSize: 17, fontWeight: 600 }}>{t("noAccess")}</p>
          <p style={{ fontSize: 15, color: "var(--ink-2)" }}>{t("noAccessSub")}</p>
          <Link href="/" className="btn btn-primary">{t("toHome")}</Link>
        </div>
      </main>
    );
  }

  const pendingIds = EVAL_CASES.filter((c) => !results[c.id]).map((c) => c.id);

  const sleep = async (seconds: number) => {
    for (let s = seconds; s > 0; s--) {
      if (stopRef.current) break;
      setWait(s);
      await new Promise((r) => setTimeout(r, 1000));
    }
    setWait(0);
  };

  const run = async (ids: string[]) => {
    if (!ids.length) return;
    if (!window.confirm(t("confirmRun", { n: ids.length, calls: ids.length * 2 }))) return;
    stopRef.current = false;
    setNote(null);
    let current = results;
    for (let i = 0; i < ids.length; i++) {
      if (i > 0) await sleep(GAP_SECONDS);
      if (stopRef.current) {
        setNote({ text: t("stopped"), error: false });
        break;
      }
      setRunning(ids[i]);
      const res = await runEvalCase(ids[i]);
      setRunning(null);
      if (!res.ok) {
        setNote({ text: t(`ai.${res.error}`), ref: res.ref, error: true });
        break;
      }
      current = { ...current, [ids[i]]: { answers: res.answers, calls: res.calls, at: new Date().toISOString() } };
      save(current);
    }
    stopRef.current = false;
  };

  const clear = () => {
    if (!window.confirm(t("confirmClear"))) return;
    save({});
    setNote(null);
  };

  // Tổng hợp điểm
  let done = 0, doneExpected = 0, correct = 0, exact = 0, paidAsFree = 0, calls = 0;
  for (const c of EVAL_CASES) {
    const r = results[c.id];
    if (!r) continue;
    const s = scoreCase(c.expected, r.answers.map((a) => a.kind));
    done++;
    doneExpected += c.expected.length;
    correct += s.correct;
    if (s.exact) exact++;
    if (s.paidAsFree) paidAsFree++;
    calls += r.calls;
  }
  const pct = doneExpected ? Math.round((correct / doneExpected) * 100) : 0;
  const allDone = done === EVAL_CASES.length;
  const verdict = !allDone ? "pending" : pct >= 80 && paidAsFree === 0 ? "pass" : "fail";
  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? id;

  return (
    <main className="container">
      <div className="page-head">
        <div>
          <Link href="/settings" className="back-link">{t("back")}</Link>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("sub")}</p>
          <p className="hint" style={{ marginTop: 6 }}>{t("config", { model, level })}</p>
        </div>
      </div>

      <section className="card eval-summary" aria-label={t("summaryLabel")}>
        <div className="eval-stats">
          <div><span>{t("statDone")}</span><b>{t("statDoneVal", { n: done, total: EVAL_CASES.length })}</b></div>
          <div><span>{t("statCorrect")}</span><b>{done ? t("statCorrectVal", { n: correct, total: doneExpected, pct }) : "—"}</b></div>
          <div><span>{t("statExact")}</span><b>{done ? t("statDoneVal", { n: exact, total: done }) : "—"}</b></div>
          <div><span>{t("statPaid")}</span><b className={paidAsFree ? "bad" : ""}>{done ? paidAsFree : "—"}</b></div>
          <div><span>{t("verdict")}</span><b className={`verdict v-${verdict}`}>{t(`verdicts.${verdict}`)}</b></div>
        </div>
        <p className="hint">{t("goal", { total: EVAL_TOTAL })}</p>
        <div className="row" style={{ flexWrap: "wrap", gap: 10 }}>
          {!busy && pendingIds.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => void run(pendingIds)} disabled={!loaded}>
              {done === 0 ? t("run") : t("resume", { n: pendingIds.length })}
            </button>
          )}
          {busy && (
            <button type="button" className="btn btn-secondary" onClick={() => { stopRef.current = true; }}>{t("stop")}</button>
          )}
          {!busy && done > 0 && <button type="button" className="btn btn-secondary" onClick={clear}>{t("clear")}</button>}
          {done > 0 && <span className="hint">{t("callsUsed", { n: calls })}</span>}
        </div>
        <div role="status" aria-live="polite">
          {running && <p className="eval-live">{t("running", { n: EVAL_CASES.findIndex((c) => c.id === running) + 1 })}</p>}
          {wait > 0 && <p className="eval-live">{t("waiting", { s: wait })}</p>}
        </div>
        {note && (
          <div role={note.error ? "alert" : "status"}>
            <p className={note.error ? "error" : "hint"}>{note.text}</p>
            {note.ref && <p className="hint">{t("aiRef", { ref: note.ref })}</p>}
          </div>
        )}
        <p className="hint">{t("storedNote")}</p>
      </section>

      <ol className="eval-list">
        {EVAL_CASES.map((c, i) => {
          const r = results[c.id];
          const s = r ? scoreCase(c.expected, r.answers.map((a) => a.kind)) : null;
          const st = running === c.id ? "running" : !s ? "pending" : s.exact ? "ok" : s.correct > 0 ? "partial" : "wrong";
          return (
            <li key={c.id} className="card eval-case">
              <div className="eval-case-head">
                <h2>{t("caseTitle", { n: i + 1 })} <span>· {projectName(c.projectId)}</span></h2>
                <span className={`eval-st e-${st}`}>{t(`st.${st}`)}</span>
              </div>
              <blockquote className="eval-msg">{c.message}</blockquote>
              <div className="eval-cols">
                <div>
                  <h3>{t("expected")}</h3>
                  <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
                    {c.expected.map((k, j) => <KindChip key={j} kind={k} size="sm" />)}
                  </div>
                  <p className="hint" style={{ marginTop: 6 }}>{t("why")}: {c.why}</p>
                </div>
                <div>
                  <h3>{t("got")}</h3>
                  {!r ? (
                    <p className="hint">{t("notRun")}</p>
                  ) : (
                    <ul className="eval-answers">
                      {r.answers.map((a, j) => (
                        <li key={j}>
                          <KindChip kind={a.kind} size="sm" /> <b>{a.request}</b>
                          {a.reason && <span className="hint" style={{ display: "block" }}>{a.reason}</span>}
                        </li>
                      ))}
                      {r.answers.length === 0 && <li className="hint">{t("noAnswers")}</li>}
                    </ul>
                  )}
                  {s?.paidAsFree && <p className="error" style={{ marginTop: 6 }}>{t("paidAsFree")}</p>}
                  {r && (
                    <p className="hint" style={{ marginTop: 6 }}>
                      {t("ranAt", { time: new Date(r.at).toLocaleString(locale === "vi" ? "vi-VN" : "en-GB") })} · {t("calls", { n: r.calls })}
                    </p>
                  )}
                </div>
              </div>
              {r && !busy && (
                <div>
                  <button type="button" className="btn btn-secondary btn-small" onClick={() => void run([c.id])}>{t("rerun")}</button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
