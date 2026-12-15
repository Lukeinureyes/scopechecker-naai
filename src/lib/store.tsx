"use client";

// Kho dữ liệu GIẢ nằm trong trình duyệt (bước 1b). Mọi thay đổi khi bấm thử được nhớ
// trong trình duyệt để các màn khớp với nhau. Bước 3 trở đi sẽ thay bằng Supabase.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as seed from "./mock-data";
import type { Member, Project, Request, Role, WorkType } from "./types";

type Data = {
  projects: Project[];
  requests: Request[];
  members: Member[];
  workTypes: WorkType[];
};

const KEY = "sc_demo_v1";
const fresh = (): Data => ({
  projects: structuredClone(seed.projects),
  requests: structuredClone(seed.requests),
  members: structuredClone(seed.members),
  workTypes: structuredClone(seed.workTypes),
});

type Store = Data & {
  role: Role;
  setRole: (r: Role) => void;
  user: { name: string; initials: string; email: string };
  /** Đã đăng nhập thật bằng Supabase (không phải bản thử) */
  signedIn: boolean;
  updateRequest: (id: string, patch: Partial<Request>) => void;
  addRequests: (list: Request[]) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  addProject: (p: Project) => void;
  setMembers: (m: Member[]) => void;
  setWorkTypes: (w: WorkType[]) => void;
  resetDemo: () => void;
};

const Ctx = createContext<Store | null>(null);

type AuthUser = { name: string; initials: string; email: string };

export function StoreProvider({ initialRole, authUser, children }: { initialRole: Role; authUser: AuthUser | null; children: React.ReactNode }) {
  const [data, setData] = useState<Data>(fresh);
  const [role, setRoleState] = useState<Role>(initialRole);
  const [loaded, setLoaded] = useState(false);

  // Đọc dữ liệu bấm thử đã lưu (nếu có) sau khi trang đã hiện.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setData(JSON.parse(saved));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {}
  }, [data, loaded]);

  const setRole = useCallback((r: Role) => {
    document.cookie = `sc_role=${r}; path=/; max-age=31536000; samesite=lax`;
    setRoleState(r);
  }, []);

  const value = useMemo<Store>(
    () => ({
      ...data,
      role,
      setRole,
      user: authUser ?? seed.CURRENT_USERS[role],
      signedIn: Boolean(authUser),
      updateRequest: (id, patch) =>
        setData((d) => ({ ...d, requests: d.requests.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      addRequests: (list) => setData((d) => ({ ...d, requests: [...list, ...d.requests] })),
      updateProject: (id, patch) =>
        setData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      addProject: (p) => setData((d) => ({ ...d, projects: [p, ...d.projects] })),
      setMembers: (members) => setData((d) => ({ ...d, members })),
      setWorkTypes: (workTypes) => setData((d) => ({ ...d, workTypes })),
      resetDemo: () => setData(fresh()),
    }),
    [data, role, setRole, authUser],
  );

  // Chờ đọc xong dữ liệu bấm thử đã lưu rồi mới hiện trang, để các màn không bị nhảy nội dung.
  return <Ctx.Provider value={value}>{loaded ? children : null}</Ctx.Provider>;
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
    const client = (id: string) => seed.clients.find((c) => c.id === id);
    const clientName = (p: Project) => p.clientName ?? client(p.clientId)?.name ?? "";
    const workType = (id: string) => s.workTypes.find((w) => w.id === id);
    const amountOf = (r: Pick<Request, "kind" | "hours" | "typeId">) =>
      r.kind === "in" ? 0 : Math.round(r.hours * (workType(r.typeId)?.rate ?? 0));
    return { project, client, clientName, workType, amountOf };
  }, [s]);
}
