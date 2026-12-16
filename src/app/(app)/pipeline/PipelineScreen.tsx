"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { KindChip } from "@/components/Chips";
import { IconBack, IconNext } from "@/components/Icons";
import { useFormat } from "@/lib/format";
import { COLUMNS } from "@/lib/pipeline";
import { useLookups, useStore } from "@/lib/store";
import type { Request } from "@/lib/types";

export default function PipelineScreen() {
  const t = useTranslations("pipeline");
  const ts = useTranslations("status");
  const tc = useTranslations("common");
  const f = useFormat();
  const params = useSearchParams();
  const { requests, projects } = useStore();
  const { project, amountOf } = useLookups();
  const [proj, setProj] = useState("all");

  const list = requests.filter((r) => proj === "all" || r.projectId === proj);
  const columns = COLUMNS.map((c) => {
    const items = list.filter((r) => c.sts.includes(r.status));
    const total = items.filter((r) => r.status !== "free" && r.status !== "rejected").reduce((s, r) => s + amountOf(r), 0);
    return { ...c, items, sum: c.total ? t(c.total, { money: f.money(total) }) : t("closedNote"), totalNum: total };
  });
  const quotedTotal = columns.find((c) => c.id === "quoted")!.totalNum;
  const acceptedTotal = columns.find((c) => c.id === "accepted")!.totalNum;
  const withRequests = projects.filter((p) => requests.some((r) => r.projectId === p.id));

  const card = (r: Request, phone: boolean) => {
    const amt = amountOf(r);
    const closed = r.status === "free" || r.status === "rejected";
    const href = phone ? `/requests/${r.id}` : r.status === "pending" || r.status === "ask" ? "/approvals" : `/projects/${r.projectId}`;
    return (
      <Link key={r.id} href={href} className="bcard">
        <span className="row" style={{ justifyContent: "space-between", gap: 8 }}>
          <KindChip kind={r.kind} size={phone ? "sm" : "xs"} icon={false} />
          {phone && <IconNext color="#5B6170" />}
        </span>
        <span className="req" style={phone ? { fontSize: 16 } : undefined}>{r.request}</span>
        <span className="proj">{project(r.projectId)?.name}</span>
        <span className="foot">
          <b style={{ fontSize: phone ? 16 : 15 }}>{amt ? f.money(amt) : tc("free")}</b>
          {closed && <span className={`outcome s-${r.status}`}>{ts(r.status)}</span>}
        </span>
      </Link>
    );
  };

  return (
    <main className="container">
      <div>
        <h1 className="h1">{t("title")}</h1>
        <p className="sub">{t("sub")}</p>
      </div>
      <div className="page-head" style={{ gap: "12px 24px" }}>
        <div className="field small" style={{ gap: 6 }}>
          <label htmlFor="pf">{t("project")}</label>
          <select id="pf" className="select sm" style={{ minWidth: 260, borderRadius: 10 }} value={proj} onChange={(e) => setProj(e.target.value)}>
            <option value="all">{t("allProjects")}</option>
            {withRequests.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="totals">
          <div className="total-box" style={{ background: "#FFF1E6", color: "#7C2D12" }}><span>{t("waitingClient")}</span><b>{f.money(quotedTotal)}</b></div>
          <div className="total-box" style={{ background: "#DCFCE7", color: "#14532D" }}><span>{t("willCharge")}</span><b>{f.money(acceptedTotal)}</b></div>
        </div>
      </div>

      {/* Máy tính: thấy cả 5 cột */}
      <div className="board board-desktop">
        <div className="board-grid">
          {columns.map((c) => (
            <section key={c.id} className="col" aria-label={t(`col.${c.id}`)}>
              <header className="col-head" style={{ borderTopColor: c.accent }}>
                <span className="t"><h2>{t(`col.${c.id}`)}</h2><span className="n">{c.items.length}</span></span>
                <span className="sum">{c.sum}</span>
              </header>
              {c.items.map((r) => card(r, false))}
              {c.items.length === 0 && <p className="col-empty">{t("empty")}</p>}
            </section>
          ))}
        </div>
      </div>

      {/* Điện thoại: mỗi lần một cột, vuốt ngang */}
      <PhoneBoard
        initial={Math.min(COLUMNS.length - 1, Math.max(0, Number(params.get("col")) || 0))}
        tabs={columns.map((c) => ({ id: c.id, name: t(`colShort.${c.id}`), count: c.items.length }))}
        labels={{ columns: t("columnsLabel"), hint: t("swipeHint"), prev: t("prevCol"), next: t("nextCol") }}
      >
        {columns.map((c) => (
          <section key={c.id} aria-label={t(`col.${c.id}`)}>
            <div className="col-head" style={{ borderTopColor: c.accent }}>
              <span className="t"><h2 style={{ fontSize: 18 }}>{t(`col.${c.id}`)}</h2><b>{c.items.length}</b></span>
              <span className="sum" style={{ fontSize: 14 }}>{c.sum}</span>
            </div>
            {c.items.map((r) => card(r, true))}
            {c.items.length === 0 && <p className="col-empty" style={{ fontSize: 15, padding: "24px 8px" }}>{t("empty")}</p>}
          </section>
        ))}
      </PhoneBoard>
    </main>
  );
}

function PhoneBoard({ initial, tabs, labels, children }: {
  initial: number;
  tabs: { id: string; name: string; count: number }[];
  labels: { columns: string; hint: string; prev: string; next: string };
  children: React.ReactNode;
}) {
  const [col, setCol] = useState(initial);
  const swipe = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const pills = useRef<(HTMLButtonElement | null)[]>([]);
  const lock = useRef({ until: 0, target: 0 });
  const raf = useRef(0);
  const anim = useRef(0);
  const n = tabs.length;
  const motion = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

  // Dừng hiệu ứng trượt (khi người dùng chạm vào màn hình giữa chừng)
  const stopAnim = () => {
    if (anim.current) cancelAnimationFrame(anim.current);
    anim.current = 0;
    if (swipe.current) swipe.current.style.scrollSnapType = "";
    lock.current.until = 0;
  };
  useEffect(() => stopAnim, []);

  // Mở trang ở đúng cột (ví dụ khi quay lại từ màn duyệt)
  useEffect(() => {
    const el = swipe.current;
    if (el) el.scrollLeft = initial * el.clientWidth;
  }, [initial]);

  // Tên cột đang chọn luôn nằm trong vùng nhìn thấy
  useEffect(() => {
    const r = row.current, p = pills.current[col];
    if (!r || !p) return;
    const a = r.getBoundingClientRect(), b = p.getBoundingClientRect();
    if (b.left >= a.left + 16 && b.right <= a.right - 16) return;
    r.scrollBy({ left: b.left + b.width / 2 - (a.left + a.width / 2), behavior: motion() });
  }, [col]);

  const go = (i: number) => {
    i = Math.max(0, Math.min(n - 1, i));
    const el = swipe.current;
    if (el) {
      // Trượt nhanh, cùng một thời gian dù sang cột bên cạnh hay cột ở xa
      stopAnim();
      const from = el.scrollLeft, to = i * el.clientWidth;
      if (motion() === "auto" || Math.abs(to - from) < 2) {
        el.scrollLeft = to;
      } else {
        lock.current = { until: Date.now() + 1000, target: i };
        el.style.scrollSnapType = "none";
        const start = performance.now(), dur = 200;
        const step = (now: number) => {
          const k = Math.min(1, (now - start) / dur);
          el.scrollLeft = from + (to - from) * (1 - Math.pow(1 - k, 3));
          if (k < 1) anim.current = requestAnimationFrame(step);
          else {
            anim.current = 0;
            el.style.scrollSnapType = "";
            lock.current.until = 0;
          }
        };
        anim.current = requestAnimationFrame(step);
      }
    }
    setCol(i);
  };

  const onScroll = () => {
    const el = swipe.current;
    if (!el || !el.clientWidth) return;
    // Trong lúc tự trượt tới cột đã bấm, bỏ qua các cột đi ngang qua để tên cột không nhấp nháy
    if (lock.current.until && Date.now() < lock.current.until) {
      if (Math.abs(el.scrollLeft - lock.current.target * el.clientWidth) < 2) lock.current.until = 0;
      return;
    }
    lock.current.until = 0;
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const i = Math.round(el.scrollLeft / el.clientWidth);
      setCol((c) => (c === i ? c : i));
    });
  };

  return (
    <div className="board-phone">
      <div className="phone-tabs noscroll" role="tablist" aria-label={labels.columns} ref={row}>
        {tabs.map((tb, i) => (
          <button key={tb.id} ref={(el) => { pills.current[i] = el; }} type="button" role="tab" className="pill" aria-selected={i === col} onClick={() => go(i)}>
            {tb.name} <span className="count">{tb.count}</span>
          </button>
        ))}
      </div>
      <div className="phone-nav">
        <button type="button" className="round-btn" aria-label={labels.prev} disabled={col === 0} onClick={() => go(col - 1)}><IconBack size={20} /></button>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <div className="dots" aria-hidden="true">{tabs.map((tb, i) => <span key={tb.id} className={i === col ? "on" : ""} />)}</div>
          <span className="hint" style={{ fontSize: 13 }}>{labels.hint}</span>
        </div>
        <button type="button" className="round-btn" aria-label={labels.next} disabled={col === n - 1} onClick={() => go(col + 1)}><IconNext size={20} /></button>
      </div>
      <div className="swipe noscroll" ref={swipe} onScroll={onScroll} onTouchStart={stopAnim} onPointerDown={stopAnim}>{children}</div>
    </div>
  );
}
