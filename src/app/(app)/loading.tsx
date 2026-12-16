import { getTranslations } from "next-intl/server";

// Hiện ngay khi bấm chuyển trang, trong lúc chờ máy chủ trả trang mới
export default async function Loading() {
  const t = await getTranslations("common");
  return (
    <main className="container" aria-busy="true">
      <span className="sr-only" role="status">{t("loading")}</span>
      <div className="skel" style={{ width: 220, height: 34 }} />
      <div className="skel" style={{ width: "min(420px, 80%)", height: 18 }} />
      <div className="skel-grid">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 150 }} />)}
      </div>
    </main>
  );
}
