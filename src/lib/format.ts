"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";

/** Định dạng tiền, giờ và ngày theo ngôn ngữ đang chọn. Chữ đi kèm lấy từ file ngôn ngữ. */
export function useFormat() {
  const locale = useLocale();
  const t = useTranslations("format");
  return useMemo(() => {
    const num = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "vi-VN");
    return {
      money: (n: number) => t("money", { amount: num(Math.round(n)) }),
      hours: (h: number) => t("hours", { h: num(h) }),
      num,
      /** Ngày dạng dd/mm, tính lùi từ hôm nay */
      date: (daysAgo: number) => {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);
        return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
      },
      relative: (daysAgo: number) =>
        daysAgo === 0 ? t("today") : daysAgo === 1 ? t("yesterday") : t("daysAgo", { n: daysAgo }),
      now: () => {
        const d = new Date();
        const p = (x: number) => String(x).padStart(2, "0");
        return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
      },
    };
  }, [locale, t]);
}
