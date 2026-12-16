"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { IconChat } from "@/components/Icons";
import type { ToolUse } from "@/lib/ai/assistant";
import { ask } from "./actions";

type Msg =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; uses: ToolUse[]; calls: number }
  | { role: "error"; text: string; ref?: string };

const TOOLS = ["list_projects", "get_project_details", "summarize_requests", "list_requests"];
const PERIODS = ["today", "this_week", "this_month", "last_30_days", "all"];

export default function AssistantScreen() {
  const t = useTranslations("assistant");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const history = msgs.flatMap((m) => (m.role === "error" ? [] : [{ role: m.role, text: m.text }]));
    setMsgs((ms) => [...ms, { role: "user", text: question }]);
    setQ("");
    setBusy(true);
    let res: Awaited<ReturnType<typeof ask>>;
    try {
      res = await ask(history, question);
    } catch {
      res = { ok: false, error: "generic" };
    }
    setBusy(false);
    setMsgs((ms) => [
      ...ms,
      res.ok ? { role: "assistant", text: res.text, uses: res.uses, calls: res.calls } : { role: "error", text: t(`ai.${res.error}`), ref: res.ref },
    ]);
  };

  const useLabel = (u: ToolUse) => {
    const base = TOOLS.includes(u.tool) ? t(`tools.${u.tool}`) : t("tools.other", { name: u.tool });
    const extra = [u.project, u.period && PERIODS.includes(u.period) ? t(`period.${u.period}`) : ""].filter(Boolean).join(", ");
    return extra ? `${base} (${extra})` : base;
  };

  return (
    <main className="container tight" style={{ gap: 20 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("sub")}</p>
        </div>
        {msgs.length > 0 && (
          <button type="button" className="btn btn-secondary" onClick={() => setMsgs([])} disabled={busy}>{t("restart")}</button>
        )}
      </div>

      <section className="card chat" aria-label={t("logLabel")}>
        <div className="chat-log" aria-live="polite">
          {msgs.length === 0 && (
            <div className="empty-box" style={{ border: 0, minHeight: 0, padding: "24px 8px" }}>
              <IconChat size={36} color="#5B6170" />
              <p style={{ fontSize: 17, fontWeight: 600, color: "var(--ink)" }}>{t("emptyTitle")}</p>
              <p style={{ fontSize: 15, maxWidth: 480 }}>{t("emptySub")}</p>
            </div>
          )}
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="bubble me"><span className="sr-only">{t("you")}: </span>{m.text}</div>
            ) : m.role === "assistant" ? (
              <div key={i} className="bubble ai">
                <span className="sr-only">{t("aiLabel")}: </span>
                <div className="text">{m.text}</div>
                {m.uses.length > 0 && (
                  <div className="uses">
                    <span>{t("looked", { n: m.calls })}</span>
                    <ul>{m.uses.map((u, j) => <li key={j}>{useLabel(u)}</li>)}</ul>
                  </div>
                )}
              </div>
            ) : (
              <div key={i} className="bubble err" role="alert">
                {m.text}
                {m.ref && <span className="hint" style={{ display: "block", marginTop: 4 }}>{t("aiRef", { ref: m.ref })}</span>}
              </div>
            ),
          )}
          {busy && <div className="bubble ai thinking" role="status">{t("thinking")}</div>}
          <div ref={endRef} />
        </div>

        <div className="chat-samples" aria-label={t("samplesLabel")}>
          {(["s1", "s2", "s3", "s4"] as const).map((k) => (
            <button key={k} type="button" className="chip-btn" onClick={() => send(t(`samples.${k}`))} disabled={busy}>{t(`samples.${k}`)}</button>
          ))}
        </div>

        <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(q); }}>
          <label htmlFor="ask" className="sr-only">{t("inputLabel")}</label>
          <textarea
            id="ask"
            className="textarea"
            rows={2}
            maxLength={1000}
            placeholder={t("placeholder")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(q);
              }
            }}
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !q.trim()}>{busy ? t("sending") : t("send")}</button>
        </form>
        <span className="hint" style={{ padding: "0 20px 16px" }}>{t("hint")}</span>
      </section>
    </main>
  );
}
