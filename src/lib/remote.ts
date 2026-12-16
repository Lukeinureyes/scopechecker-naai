// Đọc và ghi dữ liệu của app trong kho dữ liệu Supabase (bước 5).
// Dùng được ở cả phía máy chủ (lần mở trang đầu) lẫn trình duyệt (mỗi lần bấm lưu).
// Quyền được kiểm tra ngay trong kho dữ liệu (Row Level Security, xem supabase/setup.sql).

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Client, Member, Project, Request, Role, ScopeEvent, ScopeItem, WorkType } from "./types";

export type AppData = {
  clients: Client[];
  projects: Project[];
  requests: Request[];
  members: Member[];
  workTypes: WorkType[];
};

export type RemoteState = {
  data: AppData;
  /** Vai của người đang đăng nhập; null = chưa có trong workspace hoặc đã bị khóa */
  role: Role | null;
  /** Mã thành viên của người đang đăng nhập */
  meId: string | null;
  /** Đã có workspace chưa (chưa có thì người đăng nhập đầu tiên tạo) */
  hasWorkspace: boolean;
  /** Tên workspace (chỉ người trong workspace đọc được) */
  workspaceName: string | null;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const DAY = 86_400_000;
const daysSince = (iso: string | null | undefined) => (iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY)) : 0);

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as T;
}

/** Tải toàn bộ dữ liệu mà người đang đăng nhập được phép xem */
export async function fetchAll(sb: SupabaseClient, userId: string): Promise<RemoteState> {
  const exists = await sb.rpc("workspace_exists");
  if (exists.error) throw new Error(exists.error.message);
  const [workspace, clients, workTypes, projects, items, events, requests, members] = await Promise.all([
    sb.from("workspace").select("name"),
    sb.from("clients").select("*").order("sort"),
    sb.from("work_types").select("*").order("sort"),
    sb.from("projects").select("*").order("sort"),
    sb.from("scope_items").select("*").order("sort"),
    sb.from("scope_events").select("*").order("id"),
    sb.from("requests").select("*").order("created_at", { ascending: false }),
    sb.from("members").select("*").order("sort").order("created_at"),
  ]).then((all) => all.map((r) => check<Row[]>(r)));

  const itemsOf = (pid: string): ScopeItem[] =>
    items.filter((i) => i.project_id === pid).map((i) => ({ id: i.id, name: i.name, desc: i.descr, maxRev: i.max_rev, usedRev: i.used_rev }));
  const historyOf = (pid: string): ScopeEvent[] =>
    events.filter((e) => e.project_id === pid).map((e) => ({ kind: e.kind, at: e.at_text, by: e.by_name }));

  const me = members.find((m) => m.user_id === userId);
  const active = Boolean(me && me.status === "active");
  return {
    role: active ? me!.role : null,
    meId: active ? me!.id : null,
    hasWorkspace: Boolean(exists.data),
    workspaceName: workspace[0]?.name ?? null,
    data: {
      clients: clients.map((c) => ({ id: c.id, name: c.name, business: c.business, assigneeId: c.assignee_id ?? null })),
      workTypes: workTypes.map((w) => ({ id: w.id, name: w.name, rate: w.rate })),
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        clientId: p.client_id ?? "",
        clientName: p.client_name ?? undefined,
        scopeStatus: p.scope_status,
        done: p.done,
        updatedDaysAgo: daysSince(p.updated_at),
        rawText: p.raw_text ?? undefined,
        assigneeId: p.assignee_id ?? null,
        items: itemsOf(p.id),
        history: historyOf(p.id),
      })),
      requests: requests.map((r) => ({
        id: r.id,
        projectId: r.project_id,
        kind: r.kind,
        typeId: r.type_id,
        hours: Number(r.hours),
        status: r.status,
        request: r.request,
        quote: r.quote,
        reason: r.reason,
        item: r.item,
        sentBy: r.sent_by,
        decidedBy: r.decided_by ?? undefined,
        checkId: r.check_id ?? undefined,
        daysAgo: daysSince(r.created_at),
      })),
      members: members.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        role: m.role,
        status: m.status,
        protected: m.protected,
        userId: m.user_id,
        demo: m.demo ?? null,
      })),
    },
  };
}

/* ---------- Ghi dữ liệu ---------- */

const requestRow = (r: Partial<Request>): Row => {
  const row: Row = {};
  if (r.projectId !== undefined) row.project_id = r.projectId;
  if (r.kind !== undefined) row.kind = r.kind;
  if (r.typeId !== undefined) row.type_id = r.typeId;
  if (r.hours !== undefined) row.hours = r.hours;
  if (r.status !== undefined) row.status = r.status;
  if (r.request !== undefined) row.request = r.request;
  if (r.quote !== undefined) row.quote = r.quote;
  if (r.reason !== undefined) row.reason = r.reason;
  if (r.item !== undefined) row.item = r.item;
  if (r.sentBy !== undefined) row.sent_by = r.sentBy;
  if (r.checkId !== undefined) row.check_id = r.checkId;
  if ("decidedBy" in r) row.decided_by = r.decidedBy ?? null;
  return row;
};

const itemRows = (pid: string, items: ScopeItem[]) =>
  items.map((i, n) => ({ project_id: pid, id: i.id, name: i.name, descr: i.desc, max_rev: i.maxRev, used_rev: i.usedRev, sort: n }));

const eventRows = (pid: string, events: ScopeEvent[]) =>
  events.map((e) => ({ project_id: pid, kind: e.kind, at_text: e.at, by_name: e.by }));

export async function saveRequest(sb: SupabaseClient, id: string, patch: Partial<Request>) {
  const row = requestRow(patch);
  if (Object.keys(row).length) check(await sb.from("requests").update(row).eq("id", id));
}

export async function insertRequests(sb: SupabaseClient, list: Request[]) {
  if (!list.length) return;
  check(await sb.from("requests").insert(list.map((r) => ({ id: r.id, ...requestRow(r) }))));
}

/** Lưu thay đổi của một dự án. `before` là dự án trước khi sửa, để biết dòng nhật ký nào là mới. */
export async function saveProject(sb: SupabaseClient, before: Project, patch: Partial<Project>) {
  const row: Row = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.scopeStatus !== undefined) row.scope_status = patch.scopeStatus;
  if (patch.done !== undefined) row.done = patch.done;
  if ("rawText" in patch) row.raw_text = patch.rawText ?? null;
  if ("clientName" in patch) row.client_name = patch.clientName ?? null;
  if ("assigneeId" in patch) row.assignee_id = patch.assigneeId ?? null;
  if (patch.clientId !== undefined) row.client_id = patch.clientId || null;
  if (Object.keys(row).length || patch.updatedDaysAgo === 0) row.updated_at = new Date().toISOString();
  if (Object.keys(row).length) check(await sb.from("projects").update(row).eq("id", before.id));

  if (patch.items) {
    check(await sb.from("scope_items").delete().eq("project_id", before.id));
    if (patch.items.length) check(await sb.from("scope_items").insert(itemRows(before.id, patch.items)));
  }
  if (patch.history && patch.history.length > before.history.length) {
    check(await sb.from("scope_events").insert(eventRows(before.id, patch.history.slice(before.history.length))));
  }
}

export async function insertProject(sb: SupabaseClient, p: Project) {
  check(
    await sb.from("projects").insert({
      id: p.id,
      name: p.name,
      client_id: p.clientId || null,
      client_name: p.clientName ?? null,
      scope_status: p.scopeStatus,
      done: p.done,
      raw_text: p.rawText ?? null,
      assignee_id: p.assigneeId ?? null,
    }),
  );
  if (p.items.length) check(await sb.from("scope_items").insert(itemRows(p.id, p.items)));
  if (p.history.length) check(await sb.from("scope_events").insert(eventRows(p.id, p.history)));
}

export async function insertClient(sb: SupabaseClient, c: Client) {
  check(await sb.from("clients").insert({ id: c.id, name: c.name, business: c.business, assignee_id: c.assigneeId ?? null, sort: Date.now() % 1e9 }));
}

export async function saveClient(sb: SupabaseClient, id: string, patch: Partial<Client>) {
  const row: Row = {};
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.business !== undefined) row.business = patch.business;
  if ("assigneeId" in patch) row.assignee_id = patch.assigneeId ?? null;
  if (Object.keys(row).length) check(await sb.from("clients").update(row).eq("id", id));
}

/** Trưởng nhóm thêm một tài khoản đã có trong Supabase vào workspace, theo email */
export async function addMemberByEmail(sb: SupabaseClient, email: string): Promise<"added" | "exists" | "not_found" | "demo"> {
  const { data, error } = await sb.rpc("add_member_by_email", { p_email: email });
  if (error) throw new Error(error.message);
  return data as "added" | "exists" | "not_found" | "demo";
}

/** Trưởng nhóm đổi tên thành viên. Kho dữ liệu kiểm tra quyền (hàm rename_member trong supabase/setup.sql). */
export async function renameMember(sb: SupabaseClient, id: string, name: string) {
  const { data, error } = await sb.rpc("rename_member", { p_id: id, p_name: name });
  if (error) throw new Error(error.message);
  return data as "ok" | "name" | "demo" | "not_found";
}

/** Lưu danh sách thành viên: đổi vai, khóa / mở khóa, xóa */
export async function saveMembers(sb: SupabaseClient, before: Member[], after: Member[]) {
  for (const m of after) {
    const old = before.find((o) => o.id === m.id);
    if (old && (old.role !== m.role || old.status !== m.status)) {
      check(await sb.from("members").update({ role: m.role, status: m.status }).eq("id", m.id));
    }
  }
  const removed = before.filter((o) => !after.some((m) => m.id === o.id)).map((o) => o.id);
  if (removed.length) check(await sb.from("members").delete().in("id", removed));
}

export async function saveWorkTypes(sb: SupabaseClient, before: WorkType[], after: WorkType[]) {
  if (after.length) check(await sb.from("work_types").upsert(after.map((w, n) => ({ id: w.id, name: w.name, rate: w.rate, sort: n }))));
  const removed = before.filter((o) => !after.some((w) => w.id === o.id)).map((o) => o.id);
  if (removed.length) check(await sb.from("work_types").delete().in("id", removed));
}

export async function resetSampleData(sb: SupabaseClient) {
  const { error } = await sb.rpc("reset_sample_data");
  if (error) throw new Error(error.message);
}
