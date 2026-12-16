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
import { initialsOf } from "./supabase/config";
import type { Client, Member, Project, Request, Role, WorkType } from "./types";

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
 * setup: đã đăng nhập, app chưa có workspace (người đầu tiên tạo workspace)
 * none: đã đăng nhập nhưng chưa được thêm vào workspace hoặc đã bị khóa
 * error: đã đăng nhập nhưng không tải được dữ liệu (ví dụ chưa chạy supabase/setup.sql)
 */
export type Access = "local" | "ok" | "setup" | "none" | "error";

/** Mã thành viên của người đang dùng bản thử trên máy (theo vai đang chọn) */
const LOCAL_ME: Record<Role, string> = { leader: "m1", member: "m2" };

/**
 * Bản thử trên máy: lọc dữ liệu giống quy tắc trong kho dữ liệu thật (supabase/setup.sql),
 * để khi chọn "xem như Thành viên" thì chỉ thấy khách và dự án mình phụ trách.
 * Với tài khoản thật, việc lọc do chính kho dữ liệu làm (Row Level Security), không phải ở đây.
 */
function visibleTo(d: AppData, role: Role, me: string): AppData {
  if (role === "leader") return d;
  const myClients = new Set(d.clients.filter((c) => c.assigneeId === me).map((c) => c.id));
  const projects = d.projects.filter((p) => p.assigneeId === me || myClients.has(p.clientId));
  const pids = new Set(projects.map((p) => p.id));
  const viaProject = new Set(d.projects.filter((p) => p.assigneeId === me).map((p) => p.clientId));
  return {
    ...d,
    clients: d.clients.filter((c) => myClients.has(c.id) || viaProject.has(c.id)),
    projects,
    requests: d.requests.filter((r) => pids.has(r.projectId)),
  };
}

type AuthUser = { id: string; name: string; initials: string; email: string };

type Store = AppData & {
  role: Role;
  setRole: (r: Role) => void;
  user: { name: string; initials: string; email: string };
  /** Mã thành viên của người đang dùng (để biết mình phụ trách gì) */
  meId: string | null;
  /** Đang dùng tài khoản dùng thử */
  isDemo: boolean;
  workspaceName: string | null;
  /** Đã đăng nhập thật bằng Supabase (không phải bản thử) */
  signedIn: boolean;
  access: Access;
  updateRequest: (id: string, patch: Partial<Request>) => void;
  addRequests: (list: Request[]) => void;
  /** Trả về true khi đã lưu xong (hoặc ở bản thử không có kho dữ liệu) */
  updateProject: (id: string, patch: Partial<Project>) => Promise<boolean>;
  addProject: (p: Project) => void;
  addClient: (c: Client) => void;
  /** Tìm khách theo tên (trong những khách mình được xem); chưa có thì tạo mới, mình phụ trách. Trả về mã khách. */
  ensureClient: (name: string) => string;
  updateClient: (id: string, patch: Partial<Client>) => Promise<boolean>;
  /** Trưởng nhóm thêm thành viên bằng email (tài khoản đã có trong Supabase) */
  addMember: (email: string) => Promise<"added" | "exists" | "not_found" | "demo" | "error">;

  setMembers: (m: Member[]) => void;
  setWorkTypes: (w: WorkType[]) => Promise<boolean>;
  /** Trưởng nhóm đổi tên một thành viên */
  renameMember: (id: string, name: string) => Promise<"ok" | "name" | "demo" | "not_found" | "error">;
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
  const access: Access = !signedIn ? "local" : !remote ? "error" : !remote.hasWorkspace ? "setup" : remote.role ? "ok" : "none";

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

  /**
   * Ghi vào Supabase ở chế độ đăng nhập thật; lỗi thì báo cho người dùng.
   * Các lần ghi chạy lần lượt theo thứ tự bấm (ví dụ tạo khách xong rồi mới tạo dự án của khách đó).
   */
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const persist = useCallback(
    (job: (sb: ReturnType<typeof createClient>) => Promise<void>): Promise<boolean> => {
      if (!isRemote) return Promise.resolve(true);
      const done = queue.current
        .then(() => job(createClient()))
        .then(
          () => true,
          (e) => {
            console.error("Không lưu được vào Supabase:", e instanceof Error ? e.message : e);
            setSaveError(true);
            return false;
          },
        );
      queue.current = done;
      return done;
    },
    [isRemote],
  );

  const value = useMemo<Store>(() => {
    const role: Role = isRemote ? (remote?.role ?? "member") : localRole;
    const meId = isRemote ? (remote?.meId ?? null) : LOCAL_ME[role];
    const shown = isRemote ? data : visibleTo(data, role, LOCAL_ME[role]);
    return {
      ...shown,
      role,
      setRole,
      // Tên hiển thị lấy theo danh sách thành viên (trưởng nhóm có thể đã đổi tên)
      user: (() => {
        const base = authUser ?? seed.CURRENT_USERS[role];
        const mine = data.members.find((m) => m.id === meId)?.name?.trim();
        return mine && mine !== base.name ? { ...base, name: mine, initials: initialsOf(mine) } : base;
      })(),
      meId,
      isDemo: Boolean(isRemote && data.members.find((m) => m.id === meId)?.demo),
      workspaceName: isRemote ? (remote?.workspaceName ?? null) : null,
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
        return before ? persist((sb) => remoteApi.saveProject(sb, before, patch)) : Promise.resolve(false);
      },
      addProject: (p) => {
        setData((d) => ({ ...d, projects: [p, ...d.projects] }));
        latest.current = { ...latest.current, projects: [p, ...latest.current.projects] };
        persist((sb) => remoteApi.insertProject(sb, p));
      },
      addClient: (c) => {
        setData((d) => ({ ...d, clients: [...d.clients, c] }));
        latest.current = { ...latest.current, clients: [...latest.current.clients, c] };
        persist((sb) => remoteApi.insertClient(sb, c));
      },
      ensureClient: (name) => {
        const key = name.trim().toLowerCase();
        const found = shown.clients.find((c) => c.name.trim().toLowerCase() === key || c.business.trim().toLowerCase() === key);
        if (found) return found.id;
        const c: Client = { id: `c${Date.now()}`, name: name.trim(), business: "", assigneeId: meId };
        setData((d) => ({ ...d, clients: [...d.clients, c] }));
        latest.current = { ...latest.current, clients: [...latest.current.clients, c] };
        persist((sb) => remoteApi.insertClient(sb, c));
        return c.id;
      },
      updateClient: (id, patch) => {
        setData((d) => ({ ...d, clients: d.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
        latest.current = { ...latest.current, clients: latest.current.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)) };
        return persist((sb) => remoteApi.saveClient(sb, id, patch));
      },
      addMember: async (email) => {
        if (!isRemote || !authUser) {
          // Bản thử: chỉ có các tài khoản mẫu
          const found = seed.members.find((m) => m.email.toLowerCase() === email.trim().toLowerCase());
          if (!found) return "not_found";
          return latest.current.members.some((m) => m.id === found.id) ? "exists" : "added";
        }
        try {
          const sb = createClient();
          const res = await remoteApi.addMemberByEmail(sb, email.trim());
          if (res === "added") {
            const next = await remoteApi.fetchAll(sb, authUser.id);
            setData(next.data);
          }
          return res;
        } catch (e) {
          console.error("Không thêm được thành viên:", e instanceof Error ? e.message : e);
          return "error";
        }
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
        return persist((sb) => remoteApi.saveWorkTypes(sb, before, workTypes));
      },
      renameMember: async (id, name) => {
        const clean = name.trim();
        if (!clean || clean.length > 60) return "name";
        const old = latest.current.members.find((m) => m.id === id);
        if (!old) return "not_found";
        const put = (n: string) => {
          setData((d) => ({ ...d, members: d.members.map((m) => (m.id === id ? { ...m, name: n } : m)) }));
          latest.current = { ...latest.current, members: latest.current.members.map((m) => (m.id === id ? { ...m, name: n } : m)) };
        };
        put(clean);
        const out: { res: "ok" | "name" | "demo" | "not_found" | "error" } = { res: "error" };
        const ok = await persist(async (sb) => { out.res = await remoteApi.renameMember(sb, id, clean); });
        if (!isRemote) return "ok";
        if (!ok || out.res !== "ok") put(old.name);
        return ok ? out.res : "error";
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
    /** Tên người phụ trách (trống nếu chưa giao ai) */
    const memberName = (id: string | null | undefined) => (id ? (s.members.find((m) => m.id === id)?.name ?? "") : "");
    /** Người phụ trách dự án: của dự án, nếu chưa có thì của khách */
    const assigneeOf = (p: Project) => p.assigneeId || client(p.clientId)?.assigneeId || null;
    return { project, client, clientName, workType, amountOf, memberName, assigneeOf };
  }, [s]);
}
