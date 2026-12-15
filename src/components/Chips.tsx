"use client";

import { useTranslations } from "next-intl";
import type { Kind, Status } from "@/lib/types";
import { IconCheck, IconMoney, IconQuestion, IconRepeat } from "./Icons";

const ICON: Record<Kind, React.ReactNode> = {
  in: <IconCheck />,
  extra: <IconMoney />,
  unclear: <IconQuestion />,
  over: <IconRepeat />,
};

/** Nhãn AI: màu + biểu tượng + chữ, để không phải phân biệt chỉ bằng màu */
export function KindChip({ kind, long = false, size, icon = true }: { kind: Kind; long?: boolean; size?: "sm" | "xs"; icon?: boolean }) {
  const t = useTranslations("labels");
  return (
    <span className={`chip k-${kind} ${size ?? ""}`}>
      {icon && ICON[kind]}
      {t(`${long ? "long" : "short"}.${kind}`)}
    </span>
  );
}

export function StatusChip({ status, long = false, large = false }: { status: Status; long?: boolean; large?: boolean }) {
  const t = useTranslations(long ? "statusLong" : "status");
  return <span className={`st s-${status} ${large ? "lg" : ""}`}>{t(status)}</span>;
}
