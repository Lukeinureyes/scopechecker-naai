"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useStore } from "@/lib/store";
import type { Member } from "@/lib/types";
import { IconEdit } from "./Icons";
import SaveButton, { useSaveFlow } from "./SaveButton";

/**
 * Ô tên trong bảng thành viên. Trưởng nhóm bấm bút chì để đổi tên.
 * Enter để lưu, Esc để hủy. Kho dữ liệu cũng kiểm tra quyền (hàm rename_member).
 */
export default function MemberName({ m, canRename }: { m: Member; canRename: boolean }) {
  const t = useTranslations("settings");
  const { renameMember } = useStore();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(m.name);
  const [err, setErr] = useState<string | null>(null);
  const dirty = Boolean(value.trim()) && value.trim() !== m.name;
  const flow = useSaveFlow(dirty);
  const shown = m.name || t("invitedName");

  const open = () => { setValue(m.name); setErr(null); setEditing(true); };
  const close = () => { setEditing(false); setErr(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty) return;
    const next = value.trim();
    if (next.length > 60) { setErr(t("renameErr.name")); return; }
    setErr(null);
    let res = "error";
    const ok = await flow.run(async () => {
      res = await renameMember(m.id, next);
      return res === "ok";
    });
    if (ok) setTimeout(close, 1200);
    else setErr(t(`renameErr.${res === "name" || res === "demo" ? res : "error"}`));
  };

  if (!editing) {
    return (
      <div className="name-cell">
        <span>{shown}</span>
        {canRename && (
          <button type="button" className="btn-icon neutral" aria-label={t("renameOf", { name: shown })} title={t("rename")} onClick={open}>
            <IconEdit />
          </button>
        )}
      </div>
    );
  }

  return (
    <form className="name-edit" onSubmit={submit} onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
      <input
        className="input sm"
        aria-label={t("newNameOf", { name: shown })}
        value={value}
        maxLength={60}
        autoFocus
        onChange={(e) => setValue(e.target.value)}
      />
      <SaveButton state={flow.state} />
      <button type="button" className="btn btn-secondary btn-small" onClick={close}>{t("renameCancel")}</button>
      {err && <span className="hint" role="alert" style={{ color: "#b91c1c", flexBasis: "100%" }}>{err}</span>}
    </form>
  );
}
