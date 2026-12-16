"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { IconCheck } from "./Icons";

/**
 * Nút Lưu có 4 trạng thái nhìn khác nhau:
 * - idle: chưa có gì thay đổi (xám, không bấm được)
 * - dirty: có thay đổi chưa lưu (xanh dương, bấm được)
 * - saving: đang lưu
 * - saved: vừa lưu xong (xanh lá, có dấu ✓), tự về idle sau vài giây
 */
export type SaveState = "idle" | "dirty" | "saving" | "saved";

export function useSaveFlow(dirty: boolean) {
  const [phase, setPhase] = useState<"none" | "saving" | "saved">("none");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const run = async (job: () => Promise<boolean>) => {
    if (timer.current) clearTimeout(timer.current);
    setPhase("saving");
    // Giữ chữ "Đang lưu…" ít nhất một chút để người dùng kịp thấy
    const [ok] = await Promise.all([job(), new Promise((r) => setTimeout(r, 400))]);
    setPhase(ok ? "saved" : "none");
    if (ok) timer.current = setTimeout(() => setPhase("none"), 2500);
    return ok;
  };

  const state: SaveState = phase === "saving" ? "saving" : dirty ? "dirty" : phase === "saved" ? "saved" : "idle";
  return { state, run };
}

export default function SaveButton({
  state, label, type = "submit", onClick, small = true,
}: { state: SaveState; label?: string; type?: "submit" | "button"; onClick?: () => void; small?: boolean }) {
  const t = useTranslations("common");
  const text = state === "saving" ? t("saving") : state === "saved" ? t("savedOk") : (label ?? t("save"));
  return (
    <button
      type={type}
      onClick={onClick}
      className={`btn save-btn save-${state}${small ? " btn-small" : ""}`}
      disabled={state !== "dirty"}
      title={state === "idle" ? t("nothingToSave") : undefined}
    >
      {state === "saving" && <span className="save-spin" aria-hidden="true" />}
      {state === "saved" && <IconCheck size={16} />}
      <span aria-live="polite">{text}</span>
    </button>
  );
}
