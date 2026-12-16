"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { IconBack } from "./Icons";

/**
 * Thành viên tạo dự án mới: dự án ở trạng thái Nháp và do chính người tạo phụ trách.
 * Khách gõ mới thì cũng do người tạo phụ trách. Trưởng nhóm sẽ tách hạng mục và chốt phạm vi.
 */
export default function NewProjectForm() {
  const t = useTranslations("newProject");
  const tc = useTranslations("common");
  const router = useRouter();
  const { addProject, ensureClient, meId, clients } = useStore();
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [raw, setRaw] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !client.trim()) {
      setError(t("needName"));
      return;
    }
    const id = `p${Date.now()}`;
    addProject({
      id,
      name: name.trim(),
      clientId: ensureClient(client),
      scopeStatus: "draft",
      done: false,
      updatedDaysAgo: 0,
      items: [],
      history: [],
      rawText: raw.trim() || undefined,
      assigneeId: meId,
    });
    router.push(`/projects/${id}`);
  };

  return (
    <main className="container tight">
      <Link href="/" className="back-link"><IconBack />{tc("allProjects")}</Link>
      <div>
        <h1 className="h1">{t("title")}</h1>
        <p className="sub">{t("sub")}</p>
      </div>
      <form className="card stack" style={{ padding: "24px", gap: 16 }} onSubmit={submit}>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <div className="field" style={{ flex: "1 1 260px" }}>
            <label htmlFor="np-name">{t("name")}</label>
            <input id="np-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field" style={{ flex: "1 1 260px" }}>
            <label htmlFor="np-client">{t("client")}</label>
            <input id="np-client" className="input" list="np-client-list" value={client} onChange={(e) => setClient(e.target.value)} />
            <datalist id="np-client-list">
              {clients.map((c) => <option key={c.id} value={c.name}>{c.business}</option>)}
            </datalist>
            <span className="hint">{t("clientHint")}</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="np-raw">{t("raw")}</label>
          <textarea id="np-raw" className="textarea" rows={6} value={raw} placeholder={t("rawPlaceholder")} onChange={(e) => setRaw(e.target.value)} />
          <span className="hint">{t("rawHint")}</span>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button type="submit" className="btn btn-primary">{t("submit")}</button>
        </div>
      </form>
    </main>
  );
}
