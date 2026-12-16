"use client";

// Kho dữ liệu dùng chung cho mọi màn.
// - Đã đăng nhập thật: dữ liệu đọc từ Supabase; mỗi lần bấm lưu thì màn hình đổi ngay,
//   đồng thời ghi vào Supabase. Ghi lỗi thì hiện thông báo.
// - Chạy thử trên máy, chưa nối Supabase: dữ liệu giả, nhớ trong trình duyệt.

import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as seed from "./mock-data";
import * as remoteApi from "./remote";
import type { AppData, RemoteState } from "./remote";
import { createClient } from "./supabase/client";
import type { Member, Project, Request, Role, WorkType } from "./types";

const KEY = "sc_demo_v1";
const fresh = (): AppData => ({
  clients: structuredClone(seed.clients),
  projects: structuredClone(seed.projects),
  requests: structuredClone(seed.requests),
  members: structuredClone(seed.members),
  workTypes: structuredClone(seed.workTypes),
});

/**
 * local: bản thử trên máy (dữ liệu giả)
 * ok: đã đăng nhập, có quyền
 * none: đã đăng nhập nhưng chưa có trong nhóm hoặc đã bị khóa
 * error: đã đăng nhập nhưng không tải được dữ liệu (ví dụ chưa chạy supabase/setup.sql)
 */
export type Access = "local" | "ok" | "none" | "error";

type AuthUser = { id: string; name: string; initials: string; email: string };

type Store = AppData & {
  role: Role;
  setRole: (r: Role) => void;
  user: { name: string; initials: string; email: string };
  /** Đã đăng nhập thật bằng Supabase (không phải bản thử) */
  signedIn: boolean;
  access: Access;
  updateRequest: (id: string, patch: Partial<Request>) => void;
  addRequests: (list: Request[]) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  addProject: (p: Project) => void;
  setMembers: (m: Member[]) => void;
  setWorkTypes: (w: WorkType[]) => void;
  /** Đưa dữ liệu về như ban đầu. Trả về false nếu không làm được. */
  resetDemo: () => Promise<boolean>;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({
  initialRole,
  authUser,
  remote,
  children,
}: {
  initialRole: Role;
  authUser: AuthUser | null;
  remote: RemoteState | null;
  children: React.ReactNode;
}) {
  const signedIn = Boolean(authUser);
  const isRemote = signedIn && Boolean(remote);
  const access: Access = !signedIn ? "local" : !remote ? "error" : remote.role ? "ok" : "none";

  const [data, setData] = useState<AppData>(() => remote?.data ?? fresh());
  const [localRole, setLocalRole] = useState<Role>(initialRole);
  const [loaded, setLoaded] = useState(isRemote);
  const [saveError, setSaveError] = useState(false);
  const t = useTranslations("common");

  // Luôn giữ bản dữ liệu mới nhất để biết "trước khi sửa" là gì khi ghi vào Supabase.
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);

  // Bản thử: đọc dữ liệu đã lưu trong trình duyệt (nếu có) sau khi trang đã hiện.
  useEffect(() => {
    if (isRemote) return;
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const d = JSON.parse(saved) as Partial<AppData>;
        setData({ ...fresh(), ...d });
      }
    } catch {}
    setLoaded(true);
  }, [isRemote]);

  useEffect(() => {
    if (isRemote || !loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {}
  }, [data, loaded, isRemote]);

  const setRole = useCallback((r: Role) => {
    document.cookie = `sc_role=${r}; path=/; max-age=31536000; samesite=lax`;
    setLocalRole(r);
  }, []);

  /** Ghi vào Supabase ở chế độ đăng nhập thật; lỗi thì báo cho người dùng */
  const persist = useCallback(
    (job: (sb: ReturnType<typeof createClient>) => Promise<void>) => {
      if (!isRemote) return;
      job(createClient()).catch((e) => {
        console.error("Không lưu được vào Supabase:", e instanceof Error ? e.message : e);
        setSaveError(true);
      });
    },
    [isRemote],
  );

  const value = useMemo<Store>(() => {
    const role: Role = isRemote ? (remote?.role ?? "member") : localRole;
    return {
      ...data,
      role,
      setRole,
      user: authUser ?? seed.CURRENT_USERS[role],
      signedIn,
      access,
      updateRequest: (id, patch) => {
        const old = latest.current.requests.find((r) => r.id === id);
        setData((d) => ({ ...d, requests: d.requests.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
        latest.current = { ...latest.current, requests: latest.current.requests.map((r) => (r.id === id ? { ...r, ...patch } : r)) };
        persist((sb) => remoteApi.saveRequest(sb, id, patch));

        // Tự đếm lần sửa: duyệt "Làm miễn phí" cho một yêu cầu sửa (nhãn Trong phạm vi hoặc Vượt số lần sửa)
        // của hạng mục có giới hạn lần sửa thì cộng 1; hoàn tác thì trừ 1.
        if (!old || patch.status === undefined) return;
        const wasFree = old.status === "free";
        const nowFree = patch.status === "free";
        const kind = patch.kind ?? old.kind;
        if (wasFree === nowFree || (kind !== "in" && kind !== "over")) return;
        const proj = latest.current.projects.find((p) => p.id === old.projectId);
        const item = proj?.items.find((i) => i.name.trim().toLowerCase() === old.item.trim().toLowerCase());
        if (!proj || !item || item.maxRev === null || item.maxRev <= 0) return;
        const delta = nowFree ? 1 : -1;
        const items = proj.items.map((i) => (i === item ? { ...i, usedRev: Math.max(0, i.usedRev + delta) } : i));
        setData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === proj.id ? { ...p, items } : p)) }));
        latest.current = { ...latest.current, projects: latest.current.projects.map((p) => (p.id === proj.id ? { ...p, items } : p)) };
        persist((sb) => remoteApi.saveProject(sb, proj, { items }));
      },
      addRequests: (list) => {
        setData((d) => ({ ...d, requests: [...list, ...d.requests] }));
        persist((sb) => remoteApi.insertRequests(sb, list));
      },
      updateProject: (id, patch) => {
        const before = latest.current.projects.find((p) => p.id === id);
        setData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
        latest.current = { ...latest.current, projects: latest.current.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) };
        if (before) persist((sb) => remoteApi.saveProject(sb, before, patch));
      },
      addProject: (p) => {
        setData((d) => ({ ...d, projects: [p, ...d.projects] }));
        latest.current = { ...latest.current, projects: [p, ...latest.current.projects] };
        persist((sb) => remoteApi.insertProject(sb, p));
      },
      setMembers: (members) => {
        const before = latest.current.members;
        setData((d) => ({ ...d, members }));
        latest.current = { ...latest.current, members };
        persist((sb) => remoteApi.saveMembers(sb, before, members));
      },
      setWorkTypes: (workTypes) => {
        const before = latest.current.workTypes;
        setData((d) => ({ ...d, workTypes }));
        latest.current = { ...latest.current, workTypes };
        persist((sb) => remoteApi.saveWorkTypes(sb, before, workTypes));
      },
      resetDemo: async () => {
        if (!isRemote || !authUser) {
          setData(fresh());
          return true;
        }
        try {
          const sb = createClient();
          await remoteApi.resetSampleData(sb);
          const next = await remoteApi.fetchAll(sb, authUser.id);
          setData(next.data);
          setSaveError(false);
          return true;
        } catch (e) {
          console.error("Không đặt lại được dữ liệu mẫu:", e instanceof Error ? e.message : e);
          return false;
        }
      },
    };
  }, [data, localRole, setRole, authUser, signedIn, access, isRemote, remote, persist]);

  // Bản thử: chờ đọc xong dữ liệu đã lưu rồi mới hiện trang, để các màn không bị nhảy nội dung.
  return (
    <Ctx.Provider value={value}>
      {loaded ? children : null}
      {saveError && (
        <div className="save-error" role="alert">
          <span>{t("saveError")}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => window.location.reload()}>{t("reload")}</button>
          <button type="button" className="btn-link underline" onClick={() => setSaveError(false)}>{t("dismiss")}</button>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

/** Tiện ích tra cứu */
export function useLookups() {
  const s = useStore();
  return useMemo(() => {
    const project = (id: string) => s.projects.find((p) => p.id === id);
    const client = (id: string) => s.clients.find((c) => c.id === id);
    const clientName = (p: Project) => p.clientName ?? client(p.clientId)?.name ?? "";
    const workType = (id: string) => s.workTypes.find((w) => w.id === id);
    const amountOf = (r: Pick<Request, "kind" | "hours" | "typeId">) =>
      r.kind === "in" ? 0 : Math.round(r.hours * (workType(r.typeId)?.rate ?? 0));
    return { project, client, clientName, workType, amountOf };
  }, [s]);
}
