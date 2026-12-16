"use client";

// Trợ lý chat dạng nút tròn ở góc dưới bên phải: bấm để mở khung chat ngay trên trang đang xem.
// Cuộc trò chuyện được giữ khi chuyển trang hoặc đóng khung; tải lại trang thì bắt đầu mới.
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { IconChat, IconClose } from "@/components/Icons";
import type { ToolUse } from "@/lib/ai/assistant";
import { useStore } from "@/lib/store";
import { ask } from "./actions";

type Msg =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; uses: ToolUse[]; calls: number }
  | { role: "error"; text: string; ref?: string };

const TOOLS = ["list_projects", "get_project_details", "summarize_requests", "list_requests"];
const PERIODS = ["today", "this_week", "this_month", "last_30_days", "all"];

export default function AssistantWidget() {
  const t = useTranslations("assistant");
  const { access } = useStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs, busy, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Ẩn khi chưa có quyền dùng app, và ở màn duyệt yêu cầu (nút quyết định nằm sát đáy màn hình)
  if (!(access === "ok" || access === "local") || pathname.startsWith("/requests")) return null;

  function close() {
    setOpen(false);
    fabRef.current?.focus();
  }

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
    <>
      <div className="aw-spacer" aria-hidden="true" />
      {open && (
        <section id="aw-panel" className="aw-panel" role="dialog" aria-modal="false" aria-labelledby="aw-title">
          <header className="aw-head">
            <span className="aw-avatar" aria-hidden="true"><IconChat size={20} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 id="aw-title">{t("title")}</h2>
              <p>{t("subShort")}</p>
            </div>
            {msgs.length > 0 && (
              <button type="button" className="aw-text-btn" onClick={() => setMsgs([])} disabled={busy}>{t("restart")}</button>
            )}
            <button type="button" className="aw-icon-btn" onClick={close} aria-label={t("close")}><IconClose /></button>
          </header>

          <div className="chat-log aw-log" aria-live="polite" aria-label={t("logLabel")}>
            {msgs.length === 0 && (
              <div className="aw-empty">
                <p style={{ fontSize: 16, fontWeight: 600, color: "var(--ink)" }}>{t("emptyTitle")}</p>
                <p style={{ fontSize: 14 }}>{t("emptySub")}</p>
                <div className="chat-samples aw-samples" aria-label={t("samplesLabel")}>
                  {(["s1", "s2", "s3", "s4"] as const).map((k) => (
                    <button key={k} type="button" className="chip-btn" onClick={() => send(t(`samples.${k}`))} disabled={busy}>{t(`samples.${k}`)}</button>
                  ))}
                </div>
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

          <form className="chat-input aw-input" onSubmit={(e) => { e.preventDefault(); send(q); }}>
            <label htmlFor="aw-ask" className="sr-only">{t("inputLabel")}</label>
            <textarea
              id="aw-ask"
              ref={inputRef}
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
          <span className="hint aw-hint">{t("hint")}</span>
        </section>
      )}
      <button
        ref={fabRef}
        type="button"
        className={`aw-fab${open ? " is-open" : ""}`}
        onClick={() => (open ? close() : setOpen(true))}
        aria-label={open ? t("close") : t("open")}
        aria-expanded={open}
        aria-controls="aw-panel"
        title={open ? t("close") : t("open")}
      >
        {open ? <IconClose size={26} /> : <IconChat size={28} />}
      </button>
    </>
  );
}
