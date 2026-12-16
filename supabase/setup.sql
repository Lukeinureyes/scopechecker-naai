-- Scope Checker: tạo bảng dữ liệu, phân quyền (Row Level Security) và dữ liệu mẫu.
-- Cách dùng: dán toàn bộ file này vào Supabase > SQL Editor rồi bấm Run. Chạy lại nhiều lần cũng được.
-- Không chứa key hay mật khẩu nào.

-- ============ Bảng ============
create table if not exists public.members (
  id text primary key default gen_random_uuid()::text,
  user_id uuid unique references auth.users (id) on delete cascade, -- trống với thành viên mẫu
  name text not null default '',
  email text not null default '',
  role text not null default 'member' check (role in ('leader', 'member')),
  status text not null default 'active' check (status in ('active', 'locked')),
  protected boolean not null default false, -- tài khoản chính và tài khoản demo: không ai khóa hay đổi vai được
  sort bigint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.members add column if not exists demo text check (demo in ('owner', 'member')); -- tài khoản dùng thử

-- Workspace của cả nhóm: chỉ có đúng một. Người đầu tiên đăng nhập tạo workspace và là chủ (owner).
create table if not exists public.workspace (
  id boolean primary key default true check (id), -- luôn là true: bảng chỉ chứa được 1 dòng
  name text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  business text not null default '',
  sort bigint not null default 0
);
-- Người phụ trách khách hàng (một thành viên). Trống = chưa giao ai, chỉ trưởng nhóm thấy.
alter table public.clients add column if not exists assignee_id text references public.members (id) on delete set null;

create table if not exists public.work_types (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  rate integer not null default 0 check (rate >= 0),
  sort bigint not null default 0
);

create table if not exists public.projects (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  client_id text references public.clients (id) on delete set null,
  client_name text,
  scope_status text not null default 'draft' check (scope_status in ('draft', 'locked')),
  done boolean not null default false,
  raw_text text,
  updated_at timestamptz not null default now(),
  sort bigint not null default (-extract(epoch from now()))::bigint
);
-- Người phụ trách dự án (một thành viên). Trống = chưa giao ai.
alter table public.projects add column if not exists assignee_id text references public.members (id) on delete set null;

create table if not exists public.scope_items (
  project_id text not null references public.projects (id) on delete cascade,
  id text not null,
  name text not null default '',
  descr text not null default '',
  max_rev integer check (max_rev is null or max_rev >= 0), -- trống = không giới hạn, 0 = không tính lần sửa
  used_rev integer not null default 0 check (used_rev >= 0),
  sort integer not null default 0,
  primary key (project_id, id)
);

-- Nhật ký chốt / mở khóa phạm vi
create table if not exists public.scope_events (
  id bigint generated always as identity primary key,
  project_id text not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('lock', 'unlock')),
  at_text text not null,
  by_name text not null,
  created_at timestamptz not null default now()
);

-- Mỗi lần dán tin nhắn cho AI kiểm tra (dùng từ bước 7)
create table if not exists public.checks (
  id text primary key default gen_random_uuid()::text,
  project_id text references public.projects (id) on delete cascade,
  message text not null,
  sent_by text not null default '',
  model text,
  thinking_level text,
  tokens integer,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id text primary key default gen_random_uuid()::text,
  project_id text not null references public.projects (id) on delete cascade,
  check_id text references public.checks (id) on delete set null,
  kind text not null check (kind in ('in', 'extra', 'unclear', 'over')),
  type_id text not null default '',
  hours numeric(6, 2) not null default 0 check (hours >= 0),
  status text not null default 'pending' check (status in ('pending', 'ask', 'quoted', 'accepted', 'free', 'rejected')),
  request text not null default '',
  quote text not null default '',
  reason text not null default '',
  item text not null default '',
  sent_by text not null default '',
  decided_by text,
  created_at timestamptz not null default now()
);

create index if not exists requests_project_idx on public.requests (project_id);
create index if not exists scope_events_project_idx on public.scope_events (project_id);
create index if not exists clients_assignee_idx on public.clients (assignee_id);
create index if not exists projects_assignee_idx on public.projects (assignee_id);
create index if not exists projects_client_idx on public.projects (client_id);

-- ============ Hàm kiểm tra quyền ============
-- Các hàm này chạy với quyền của chủ kho dữ liệu (security definer) để đọc được bảng thành viên
-- mà không vướng chính các quy tắc bên dưới. Chúng chỉ trả lời "có / không", không trả dữ liệu.

-- Người đang đăng nhập có trong workspace và chưa bị khóa không
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'active');
$$;

-- Người đang đăng nhập có phải trưởng nhóm (owner) không
create or replace function public.is_leader() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'active' and role = 'leader');
$$;

-- Mã thành viên của người đang đăng nhập (trống nếu chưa có trong workspace hoặc bị khóa)
create or replace function public.my_member_id() returns text
language sql stable security definer set search_path = public as $$
  select id from public.members where user_id = auth.uid() and status = 'active' limit 1;
$$;

-- Người đang đăng nhập có phải tài khoản dùng thử không
create or replace function public.is_demo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and demo is not null);
$$;

-- Được xem khách hàng này không: trưởng nhóm xem tất cả; thành viên xem khách mình phụ trách,
-- hoặc khách có dự án mình phụ trách.
create or replace function public.can_see_client(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_leader() or (
    public.my_member_id() is not null and (
      exists (select 1 from public.clients c where c.id = cid and c.assignee_id = public.my_member_id())
      or exists (select 1 from public.projects p where p.client_id = cid and p.assignee_id = public.my_member_id())
    )
  );
$$;

-- Được xem dự án này không: trưởng nhóm xem tất cả; thành viên xem dự án mình phụ trách,
-- hoặc dự án của khách mình phụ trách.
create or replace function public.can_see_project(pid text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_leader() or (
    public.my_member_id() is not null and exists (
      select 1 from public.projects p
      where p.id = pid and (
        p.assignee_id = public.my_member_id()
        or exists (select 1 from public.clients c where c.id = p.client_id and c.assignee_id = public.my_member_id())
      )
    )
  );
$$;

-- Đã có workspace chưa (ai đã đăng nhập cũng hỏi được, để biết có cần tạo workspace không)
create or replace function public.workspace_exists() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace);
$$;

-- Người đầu tiên đăng nhập tạo workspace và trở thành trưởng nhóm (owner), được bảo vệ.
create or replace function public.create_workspace(p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_email text;
  v_meta jsonb;
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  if trim(coalesce(p_name, '')) = '' then raise exception 'Cần đặt tên workspace'; end if;
  if exists (select 1 from public.workspace) then raise exception 'Workspace đã được tạo rồi'; end if;
  select email, raw_user_meta_data into v_email, v_meta from auth.users where id = auth.uid();
  insert into public.workspace (name, created_by) values (left(trim(p_name), 80), auth.uid());
  insert into public.members (user_id, name, email, role, status, protected, sort)
  values (auth.uid(), coalesce(nullif(v_meta ->> 'full_name', ''), split_part(coalesce(v_email, ''), '@', 1)),
          coalesce(v_email, ''), 'leader', 'active', true, -1)
  on conflict (user_id) do update set role = 'leader', status = 'active', protected = true, demo = null;
end $$;

-- Trưởng nhóm thêm người vào workspace bằng email, với vai Thành viên.
-- Tài khoản phải được tạo sẵn trong Supabase (Authentication > Users). Kết quả: added / exists / not_found / demo.
create or replace function public.add_member_by_email(p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_email text;
  v_meta jsonb;
begin
  if not public.is_leader() then raise exception 'Chỉ trưởng nhóm được thêm thành viên'; end if;
  if public.is_demo() then return 'demo'; end if; -- tài khoản dùng thử không thêm được thành viên thật
  select id, email, raw_user_meta_data into v_id, v_email, v_meta
  from auth.users where lower(email) = lower(trim(coalesce(p_email, ''))) limit 1;
  if v_id is null then return 'not_found'; end if;
  if exists (select 1 from public.members where user_id = v_id) then return 'exists'; end if;
  insert into public.members (user_id, name, email, role, status)
  values (v_id, coalesce(nullif(v_meta ->> 'full_name', ''), split_part(coalesce(v_email, ''), '@', 1)),
          coalesce(v_email, ''), 'member', 'active');
  return 'added';
end $$;

-- Trưởng nhóm đổi tên thành viên, kể cả tài khoản được bảo vệ và chính mình.
-- Hàm này chỉ đổi tên, không đổi vai hay trạng thái. Kết quả: ok / name / demo / not_found.
-- Tài khoản dùng thử chỉ đổi được tên thành viên mẫu, không đụng tài khoản thật.
create or replace function public.rename_member(p_id text, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_user uuid;
begin
  if not public.is_leader() then raise exception 'Chỉ trưởng nhóm được đổi tên thành viên'; end if;
  if v_name = '' or char_length(v_name) > 60 then return 'name'; end if;
  select user_id into v_user from public.members where id = p_id;
  if not found then return 'not_found'; end if;
  if v_user is not null and public.is_demo() then return 'demo'; end if;
  update public.members set name = v_name where id = p_id;
  return 'ok';
end $$;

-- Tài khoản demo Member nhận phần việc của thành viên mẫu "Minh Quân", để người xem thử
-- thấy ngay thành viên chỉ thấy khách và dự án mình phụ trách.
create or replace function public.sync_demo_member() returns void
language plpgsql security definer set search_path = public as $$
declare d text;
begin
  select id into d from public.members where demo = 'member' and user_id is not null limit 1;
  if d is null then return; end if;
  update public.clients set assignee_id = d where assignee_id = 'sample-m2';
  update public.projects set assignee_id = d where assignee_id = 'sample-m2';
end $$;

-- Thành viên không tự đổi người phụ trách, khách hàng hay phạm vi của dự án (việc của trưởng nhóm)
create or replace function public.guard_project_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_leader() then return new; end if;
  if new.assignee_id is distinct from old.assignee_id
     or new.client_id is distinct from old.client_id
     or new.scope_status is distinct from old.scope_status
     or new.raw_text is distinct from old.raw_text then
    raise exception 'Chỉ trưởng nhóm được đổi người phụ trách, khách hàng hoặc phạm vi của dự án';
  end if;
  return new;
end $$;

drop trigger if exists guard_project_update on public.projects;
create trigger guard_project_update before update on public.projects
  for each row execute function public.guard_project_update();

-- ============ Phân quyền (Row Level Security) ============
alter table public.workspace enable row level security;
alter table public.members enable row level security;
alter table public.clients enable row level security;
alter table public.work_types enable row level security;
alter table public.projects enable row level security;
alter table public.scope_items enable row level security;
alter table public.scope_events enable row level security;
alter table public.checks enable row level security;
alter table public.requests enable row level security;

-- Xóa các quy tắc cũ để tạo lại cho đúng
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public'
             and tablename in ('workspace', 'members', 'clients', 'work_types', 'projects', 'scope_items', 'scope_events', 'checks', 'requests')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Workspace: ai trong workspace cũng xem được tên; trưởng nhóm đổi tên. Tạo mới chỉ qua create_workspace.
create policy "xem workspace" on public.workspace for select to authenticated using (public.is_member());
create policy "truong nhom doi ten workspace" on public.workspace for update to authenticated
  using (public.is_leader()) with check (public.is_leader());

-- Thành viên: ai trong workspace cũng xem được danh sách (để biết ai phụ trách việc gì).
-- Trưởng nhóm đổi vai, khóa, xóa; không đụng được tài khoản được bảo vệ.
-- Tài khoản dùng thử chỉ sửa được thành viên mẫu, không đụng được tài khoản thật.
-- Thêm người mới chỉ qua add_member_by_email.
create policy "xem thanh vien" on public.members for select to authenticated using (public.is_member());
create policy "truong nhom sua thanh vien" on public.members for update to authenticated
  using (public.is_leader() and not protected and (user_id is null or not public.is_demo()))
  with check (public.is_leader() and not protected and (user_id is null or not public.is_demo()));
create policy "truong nhom xoa thanh vien" on public.members for delete to authenticated
  using (public.is_leader() and not protected and (user_id is null or not public.is_demo()));

-- Loại việc và đơn giá: ai trong workspace cũng xem; chỉ trưởng nhóm sửa.
create policy "xem don gia" on public.work_types for select to authenticated using (public.is_member());
create policy "truong nhom sua don gia" on public.work_types for all to authenticated
  using (public.is_leader()) with check (public.is_leader());

-- Khách hàng: xem theo can_see_client. Thành viên thêm khách mới thì tự đứng tên phụ trách,
-- sửa được khách mình phụ trách nhưng không giao cho người khác. Xóa: chỉ trưởng nhóm.
create policy "xem khach" on public.clients for select to authenticated using (public.can_see_client(id));
create policy "them khach" on public.clients for insert to authenticated
  with check (public.is_leader() or (public.is_member() and assignee_id = public.my_member_id()));
create policy "sua khach" on public.clients for update to authenticated
  using (public.is_leader() or assignee_id = public.my_member_id())
  with check (public.is_leader() or assignee_id = public.my_member_id());
create policy "truong nhom xoa khach" on public.clients for delete to authenticated using (public.is_leader());

-- Dự án: xem theo can_see_project. Thành viên tạo dự án mới (ở trạng thái Nháp) thì tự đứng tên phụ trách;
-- sửa được dự án mình được xem (tên, đã xong). Đổi người phụ trách, khách, phạm vi: chỉ trưởng nhóm
-- (chặn bằng guard_project_update ở trên). Xóa: chỉ trưởng nhóm.
create policy "xem du an" on public.projects for select to authenticated using (public.can_see_project(id));
create policy "them du an" on public.projects for insert to authenticated
  with check (
    public.is_leader()
    or (public.is_member() and assignee_id = public.my_member_id() and scope_status = 'draft'
        and (client_id is null or public.can_see_client(client_id)))
  );
create policy "sua du an" on public.projects for update to authenticated
  using (public.can_see_project(id)) with check (public.is_leader() or public.is_member());
create policy "truong nhom xoa du an" on public.projects for delete to authenticated using (public.is_leader());

-- Phạm vi và nhật ký chốt / mở khóa: xem theo dự án; chỉ trưởng nhóm soạn, chốt, mở khóa.
create policy "xem pham vi" on public.scope_items for select to authenticated using (public.can_see_project(project_id));
create policy "truong nhom sua pham vi" on public.scope_items for all to authenticated
  using (public.is_leader()) with check (public.is_leader());
create policy "xem nhat ky pham vi" on public.scope_events for select to authenticated using (public.can_see_project(project_id));
create policy "truong nhom ghi nhat ky pham vi" on public.scope_events for all to authenticated
  using (public.is_leader()) with check (public.is_leader());

-- Lần kiểm tra tin nhắn: xem theo dự án; ai cũng ghi được lần kiểm tra của chính mình, cho dự án mình được xem.
create policy "xem lan kiem tra" on public.checks for select to authenticated using (public.can_see_project(project_id));
create policy "luu lan kiem tra" on public.checks for insert to authenticated
  with check (public.is_member() and created_by = auth.uid() and public.can_see_project(project_id));

-- Yêu cầu của khách: xem theo dự án. Thành viên chỉ lưu yêu cầu mới ở trạng thái Chờ duyệt, cho dự án mình
-- được xem. Duyệt, sửa, xóa: chỉ trưởng nhóm (quyết định tiền).
create policy "xem yeu cau" on public.requests for select to authenticated using (public.can_see_project(project_id));
create policy "luu yeu cau moi" on public.requests for insert to authenticated
  with check (public.is_member() and public.can_see_project(project_id) and (status = 'pending' or public.is_leader()));
create policy "truong nhom duyet" on public.requests for update to authenticated
  using (public.is_leader()) with check (public.is_leader());
create policy "truong nhom xoa" on public.requests for delete to authenticated using (public.is_leader());

-- ============ Quyền truy cập bảng (grant) ============
-- Một số project Supabase mới không tự cấp quyền dùng bảng cho app. Đoạn này cấp rõ ràng:
-- - authenticated (người đã đăng nhập): được đọc, thêm, sửa, xóa ở mức bảng; còn ai được làm gì
--   cụ thể vẫn do các quy tắc Row Level Security ở trên quyết định.
-- - service_role (máy chủ của app, dùng key quản trị): toàn quyền, chỉ dùng để giữ 2 tài khoản demo.
--   Trợ lý AI và mọi màn hình khác KHÔNG dùng key này: chúng đọc dữ liệu bằng phiên đăng nhập của người dùng.
-- - anon (người chưa đăng nhập): không được đụng vào bảng nào.
grant usage on schema public to anon, authenticated, service_role;

revoke all on public.workspace, public.members, public.clients, public.work_types, public.projects,
  public.scope_items, public.scope_events, public.checks, public.requests from anon;

grant select, insert, update, delete on public.workspace, public.members, public.clients, public.work_types, public.projects,
  public.scope_items, public.scope_events, public.checks, public.requests to authenticated;

grant all on public.workspace, public.members, public.clients, public.work_types, public.projects,
  public.scope_items, public.scope_events, public.checks, public.requests to service_role;

-- Số thứ tự tự tăng của nhật ký chốt / mở khóa phạm vi
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Hàm kiểm tra quyền dùng trong các quy tắc ở trên, và các hàm app gọi
revoke execute on function public.is_member(), public.is_leader(), public.my_member_id(), public.is_demo(),
  public.can_see_client(text), public.can_see_project(text), public.workspace_exists(),
  public.create_workspace(text), public.add_member_by_email(text), public.rename_member(text, text),
  public.sync_demo_member() from public, anon;
grant execute on function public.is_member(), public.is_leader(), public.my_member_id(), public.is_demo(),
  public.can_see_client(text), public.can_see_project(text), public.workspace_exists(),
  public.create_workspace(text), public.add_member_by_email(text), public.rename_member(text, text)
  to authenticated, service_role;
-- Chỉ máy chủ của app (tài khoản demo) gọi hàm này
grant execute on function public.sync_demo_member() to service_role;

-- ============ Tài khoản mới KHÔNG tự vào workspace ============
-- Trước đây mọi tài khoản mới tự thành Thành viên. Giờ trưởng nhóm phải thêm bằng email (add_member_by_email).
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- Lần đầu chạy bản có workspace: bỏ danh sách thành viên cũ của các tài khoản thật.
-- Người đầu tiên đăng nhập sau đó sẽ tạo workspace và làm trưởng nhóm; tài khoản demo do app tự thêm lại.
do $$
begin
  if not exists (select 1 from public.workspace) then
    delete from public.members where user_id is not null;
  end if;
end $$;

-- ============ Đặt lại dữ liệu mẫu ============
-- Trưởng nhóm bấm nút "Đặt lại dữ liệu mẫu" trong Cài đặt. Tài khoản thật không bị xóa.
create or replace function public.reset_sample_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_leader() then
    raise exception 'Chỉ trưởng nhóm được đặt lại dữ liệu mẫu';
  end if;

  delete from public.requests where true;
  delete from public.checks where true;
  delete from public.scope_events where true;
  delete from public.scope_items where true;
  delete from public.projects where true;
  delete from public.clients where true;
  delete from public.work_types where true;
  delete from public.members where user_id is null;
  update public.members set status = 'active' where user_id is not null and not protected;

  insert into public.members (id, name, email, role, status, sort) values
    ('sample-m1', 'Ngọc Lan', 'lan@vidu.vn', 'leader', 'active', 100),
    ('sample-m2', 'Minh Quân', 'quan@vidu.vn', 'member', 'active', 101),
    ('sample-m3', 'Hải Yến', 'yen@vidu.vn', 'member', 'active', 102),
    ('sample-m4', 'Đức Anh', 'ducanh@vidu.vn', 'member', 'locked', 103);

  insert into public.clients (id, name, business, sort, assignee_id) values
    ('c1', 'Anh Tuấn', 'Quán cà phê Mộc', 0, 'sample-m2'),
    ('c2', 'Chị Hà', 'Tiệm bánh Mây', 1, 'sample-m3'),
    ('c3', 'Chị Thảo', 'Spa Lá', 2, 'sample-m1'),
    ('c4', 'Anh Phong', 'Yoga An', 3, 'sample-m2'),
    ('c5', 'Chị Mai', 'Tiệm hoa Cúc', 4, 'sample-m1'),
    ('c6', 'Anh Khoa', 'Nhà hàng Bếp Quê', 5, 'sample-m3'),
    ('c7', 'Chị Linh', 'Shop thời trang Linh Đan', 6, 'sample-m3'),
    ('c8', 'Anh Dũng', 'Nha khoa Sao Mai', 7, 'sample-m2'),
    ('c9', 'Chị Ngân', 'Anh ngữ Hạt Mầm', 8, 'sample-m3'),
    ('c10', 'Anh Bình', 'Xưởng gỗ Mộc An', 9, 'sample-m1');

  insert into public.work_types (id, name, rate, sort) values
    ('design', 'Thiết kế', 300000, 0),
    ('web', 'Lập trình web', 400000, 1),
    ('content', 'Viết nội dung', 200000, 2),
    ('ads', 'Chạy quảng cáo', 250000, 3);

  insert into public.projects (id, name, client_id, scope_status, done, raw_text, updated_at, sort, assignee_id) values
    ('p1', 'Website quán cà phê Mộc', 'c1', 'locked', false, null, now() - interval '0 days', 0, 'sample-m2'),
    ('p2', 'Bộ nhận diện tiệm bánh Mây', 'c2', 'locked', false, null, now() - interval '1 days', 1, 'sample-m3'),
    ('p3', 'Quảng cáo Facebook spa Lá', 'c3', 'draft', false, 'BÁO GIÁ CHẠY QUẢNG CÁO FACEBOOK – SPA LÁ
1. Lên kế hoạch quảng cáo tháng 1/2027: 1 bản kế hoạch, sửa tối đa 1 lần.
2. Thiết kế 6 hình quảng cáo khổ vuông, mỗi hình sửa tối đa 2 lần.
3. Viết nội dung cho 6 quảng cáo.
4. Chạy và theo dõi quảng cáo trong 30 ngày (tiền quảng cáo khách trả riêng).
5. Gửi 1 báo cáo kết quả cuối tháng.', now() - interval '3 days', 2, 'sample-m1'),
    ('p4', 'Landing page khóa học Yoga An', 'c4', 'locked', false, null, now() - interval '3 days', 3, 'sample-m2'),
    ('p5', 'Logo tiệm hoa Cúc', 'c5', 'locked', true, null, now() - interval '20 days', 4, 'sample-m1'),
    ('p6', 'Thực đơn và ảnh món nhà hàng Bếp Quê', 'c6', 'locked', false, null, now() - interval '2 days', 5, 'sample-m3'),
    ('p7', 'Quảng cáo shop Linh Đan tháng 12', 'c7', 'locked', false, null, now() - interval '1 days', 6, 'sample-m3'),
    ('p8', 'Website nha khoa Sao Mai', 'c8', 'locked', false, null, now() - interval '4 days', 7, 'sample-m2'),
    ('p9', 'Bài đăng Fanpage Anh ngữ Hạt Mầm', 'c9', 'draft', false, 'GÓI NỘI DUNG FANPAGE THÁNG 1/2027 – ANH NGỮ HẠT MẦM
1. Viết 12 bài đăng (3 bài mỗi tuần), mỗi bài sửa tối đa 1 lần.
2. Thiết kế 12 hình đi kèm bài đăng.
3. Lên lịch đăng bài trên Fanpage.', now() - interval '5 days', 8, 'sample-m3'),
    ('p10', 'Catalogue xưởng gỗ Mộc An', 'c10', 'locked', true, null, now() - interval '34 days', 9, 'sample-m1');

  insert into public.scope_items (project_id, id, name, descr, max_rev, used_rev, sort) values
    ('p1', 'i1', 'Thiết kế logo', '3 phương án ban đầu, chọn 1 để hoàn thiện. Bàn giao file in và file dùng trên mạng.', 2, 2, 0),
    ('p1', 'i2', 'Website 5 trang', 'Trang chủ, Thực đơn, Giới thiệu, Tin tức, Liên hệ. Hiển thị tốt trên điện thoại.', 3, 1, 1),
    ('p1', 'i3', 'Trang thực đơn có ảnh món', 'Tối đa 30 món, ảnh và giá do khách cung cấp.', 2, 0, 2),
    ('p1', 'i4', 'Hỗ trợ truyền thông khai trương', '1 bài đăng giới thiệu quán trên Fanpage.', 1, 0, 3),
    ('p1', 'i5', 'Google Maps và nút gọi điện', 'Gắn bản đồ chỉ đường và nút bấm gọi điện ở mọi trang.', null, 0, 4),
    ('p1', 'i6', 'Bàn giao và hướng dẫn', '1 buổi hướng dẫn khách tự cập nhật thực đơn và tin tức.', 0, 0, 5),
    ('p2', 'i1', 'Logo tiệm bánh', '2 phương án, chọn 1 để hoàn thiện.', 2, 1, 0),
    ('p2', 'i2', 'Danh thiếp', '1 mẫu 2 mặt, bàn giao file in.', 1, 0, 1),
    ('p2', 'i3', 'Tem dán hộp bánh', '1 mẫu tem tròn, 2 kích cỡ.', 2, 0, 2),
    ('p4', 'i1', 'Trang giới thiệu khóa học', '1 trang dài: giới thiệu, lịch học, học phí, giáo viên.', 2, 1, 0),
    ('p4', 'i2', 'Nội dung giới thiệu khóa học', 'Viết nội dung cho các phần của trang.', 2, 0, 1),
    ('p4', 'i3', 'Form đăng ký', 'Form gửi thông tin đăng ký về email của khách.', 1, 0, 2),
    ('p5', 'i1', 'Thiết kế logo', '3 phương án, chọn 1 để hoàn thiện.', 3, 3, 0),
    ('p6', 'i1', 'Chụp ảnh món ăn', '1 buổi chụp tại nhà hàng, tối đa 25 món.', 0, 0, 0),
    ('p6', 'i2', 'Thiết kế thực đơn in', 'Thực đơn 8 trang khổ A4, tiếng Việt.', 2, 1, 1),
    ('p7', 'i1', 'Thiết kế 8 hình quảng cáo', 'Khổ vuông và khổ dọc cho Facebook, Instagram.', 2, 2, 0),
    ('p7', 'i2', 'Chạy quảng cáo 31 ngày', 'Tiền quảng cáo khách trả riêng.', null, 0, 1),
    ('p7', 'i3', 'Báo cáo cuối tháng', '1 báo cáo kết quả.', 0, 0, 2),
    ('p8', 'i1', 'Website 6 trang', 'Trang chủ, Dịch vụ, Bác sĩ, Bảng giá, Tin tức, Liên hệ.', 3, 2, 0),
    ('p8', 'i2', 'Nút đặt lịch qua Zalo', 'Nút bấm mở Zalo của phòng khám ở mọi trang.', 1, 0, 1),
    ('p10', 'i1', 'Catalogue 16 trang', 'Dàn trang ảnh sản phẩm do khách cung cấp.', 2, 2, 0);

  insert into public.scope_events (project_id, kind, at_text, by_name) values
    ('p1', 'lock', '02/12/2026 09:15', 'Ngọc Lan'),
    ('p2', 'lock', '25/11/2026 14:30', 'Ngọc Lan'),
    ('p4', 'lock', '20/11/2026 10:00', 'Ngọc Lan'),
    ('p5', 'lock', '01/11/2026 08:40', 'Ngọc Lan'),
    ('p6', 'lock', '05/12/2026 16:20', 'Ngọc Lan'),
    ('p7', 'lock', '28/11/2026 11:05', 'Ngọc Lan'),
    ('p8', 'lock', '15/11/2026 09:00', 'Ngọc Lan'),
    ('p10', 'lock', '20/10/2026 15:30', 'Ngọc Lan');

  insert into public.requests (id, project_id, kind, type_id, hours, status, request, quote, reason, item, sent_by, decided_by, created_at) values
    ('r1', 'p1', 'over', 'design', 2, 'pending', 'Đổi màu logo sang xanh rêu', 'Em ơi, đổi giúp chị màu logo sang xanh rêu nhé.', 'Hạng mục Logo cho 2 lần sửa miễn phí và đã dùng hết 2/2. Lần sửa này cần báo giá.', 'Thiết kế logo', 'Minh Quân', null, now() - interval '0 days' - interval '0 seconds'),
    ('r2', 'p1', 'extra', 'web', 6, 'pending', 'Thêm trang Tuyển dụng', 'Thêm cho chị trang Tuyển dụng…', 'Phạm vi đã chốt gồm 5 trang: Trang chủ, Thực đơn, Giới thiệu, Tin tức, Liên hệ. Trang Tuyển dụng không có trong danh sách.', 'Website 5 trang', 'Minh Quân', null, now() - interval '0 days' - interval '1 seconds'),
    ('r3', 'p1', 'unclear', 'design', 3, 'pending', 'Làm banner Facebook cho ngày khai trương', '…với làm luôn mấy cái banner Facebook cho ngày khai trương nha.', 'Hạng mục “Hỗ trợ truyền thông khai trương” chỉ ghi 1 bài đăng Fanpage, không nói rõ có thiết kế banner. Nên hỏi lại khách trước khi làm.', 'Hỗ trợ truyền thông khai trương', 'Minh Quân', null, now() - interval '0 days' - interval '2 seconds'),
    ('r4', 'p1', 'in', 'web', 0.5, 'free', 'Sửa giờ mở cửa trên trang chủ', 'Trang chủ sửa giờ mở cửa thành 7h–22h.', 'Thuộc hạng mục Website 5 trang, còn lượt sửa miễn phí.', 'Website 5 trang', 'Minh Quân', 'Ngọc Lan', now() - interval '1 days' - interval '3 seconds'),
    ('r5', 'p1', 'in', 'design', 1, 'free', 'Thử thêm bản logo màu nâu', 'Logo cho chị thử thêm bản màu nâu nhé.', 'Lần sửa logo thứ 2/2, còn trong lượt miễn phí.', 'Thiết kế logo', 'Hải Yến', 'Ngọc Lan', now() - interval '5 days' - interval '4 seconds'),
    ('r6', 'p1', 'extra', 'web', 16, 'accepted', 'Thêm chức năng đặt bàn online', 'Thêm chức năng đặt bàn online được không em?', 'Đặt bàn online không có trong phạm vi website 5 trang.', 'Website 5 trang', 'Minh Quân', 'Ngọc Lan', now() - interval '7 days' - interval '5 seconds'),
    ('r7', 'p1', 'extra', 'web', 12, 'rejected', 'Làm thêm bản tiếng Anh cho website', 'Làm thêm bản tiếng Anh cho web nha.', 'Phạm vi chỉ có bản tiếng Việt.', 'Website 5 trang', 'Minh Quân', 'Ngọc Lan', now() - interval '10 days' - interval '6 seconds'),
    ('r8', 'p1', 'in', 'design', 1, 'free', 'Phóng to chữ trong logo', 'Chữ trong logo to hơn chút được không em?', 'Lần sửa logo thứ 1/2.', 'Thiết kế logo', 'Hải Yến', 'Ngọc Lan', now() - interval '12 days' - interval '7 seconds'),
    ('r9', 'p2', 'extra', 'design', 3, 'pending', 'Thiết kế thêm mẫu túi giấy đựng bánh', 'Bên em làm giúp chị luôn mẫu túi giấy in logo nhé, để kịp đặt in tuần sau.', 'Phạm vi đã chốt gồm logo, danh thiếp và tem dán hộp bánh. Túi giấy không có trong danh sách.', '—', 'Hải Yến', null, now() - interval '0 days' - interval '8 seconds'),
    ('r10', 'p2', 'extra', 'design', 4, 'quoted', 'Thiết kế thêm thẻ tích điểm', 'Làm thêm giúp chị cái thẻ tích điểm cho khách quen nha.', 'Phạm vi gồm logo, danh thiếp và tem dán hộp bánh. Thẻ tích điểm không có trong danh sách.', '—', 'Hải Yến', 'Ngọc Lan', now() - interval '2 days' - interval '9 seconds'),
    ('r11', 'p2', 'in', 'design', 1, 'free', 'Đổi màu chữ trên logo đậm hơn', 'Chữ trên logo cho đậm hơn chút em nhé.', 'Lần sửa logo thứ 1/2, còn lượt miễn phí.', 'Logo tiệm bánh', 'Hải Yến', 'Ngọc Lan', now() - interval '6 days' - interval '10 seconds'),
    ('r12', 'p4', 'unclear', 'content', 2, 'ask', 'Thêm phần cảm nhận của học viên', 'Em thêm giúp anh mấy câu cảm nhận của học viên vào trang nhé.', 'Phạm vi có mục “Nội dung giới thiệu khóa học” nhưng không nói có phần cảm nhận học viên, cũng không rõ ai viết. Cần hỏi lại khách.', 'Nội dung giới thiệu khóa học', 'Hải Yến', 'Ngọc Lan', now() - interval '1 days' - interval '11 seconds'),
    ('r13', 'p4', 'extra', 'web', 3, 'quoted', 'Gắn form đăng ký vào Google Sheets', 'Form đăng ký cho anh đổ về Google Sheets được không em?', 'Phạm vi chỉ có form gửi về email. Kết nối Google Sheets là việc thêm.', 'Form đăng ký', 'Minh Quân', 'Ngọc Lan', now() - interval '3 days' - interval '12 seconds'),
    ('r14', 'p6', 'extra', 'design', 5, 'accepted', 'Làm thêm bản thực đơn tiếng Anh', 'Làm giúp anh thêm bản thực đơn tiếng Anh cho khách nước ngoài.', 'Phạm vi chỉ có thực đơn tiếng Việt.', 'Thiết kế thực đơn in', 'Hải Yến', 'Ngọc Lan', now() - interval '2 days' - interval '13 seconds'),
    ('r15', 'p6', 'in', 'design', 1, 'free', 'Đổi giá 3 món trong thực đơn', 'Sửa giúp anh giá 3 món gà nhé.', 'Thuộc hạng mục Thiết kế thực đơn in, còn lượt sửa.', 'Thiết kế thực đơn in', 'Minh Quân', 'Ngọc Lan', now() - interval '4 days' - interval '14 seconds'),
    ('r16', 'p7', 'over', 'design', 1.5, 'quoted', 'Đổi màu nền 8 hình quảng cáo', 'Đổi hết nền sang màu hồng pastel giúp chị nha.', 'Hạng mục 8 hình quảng cáo đã dùng hết 2/2 lần sửa miễn phí.', 'Thiết kế 8 hình quảng cáo', 'Minh Quân', 'Ngọc Lan', now() - interval '1 days' - interval '15 seconds'),
    ('r17', 'p7', 'extra', 'ads', 8, 'rejected', 'Chạy thêm quảng cáo TikTok', 'Chạy thêm bên TikTok luôn được không em?', 'Phạm vi chỉ có Facebook và Instagram.', 'Chạy quảng cáo 31 ngày', 'Minh Quân', 'Ngọc Lan', now() - interval '6 days' - interval '16 seconds'),
    ('r18', 'p8', 'extra', 'web', 10, 'accepted', 'Thêm trang đặt lịch hẹn có chọn giờ', 'Anh muốn khách chọn được giờ khám ngay trên web.', 'Phạm vi chỉ có nút mở Zalo, không có hệ thống đặt lịch.', 'Nút đặt lịch qua Zalo', 'Hải Yến', 'Ngọc Lan', now() - interval '4 days' - interval '17 seconds'),
    ('r19', 'p8', 'in', 'web', 0.5, 'free', 'Cập nhật số điện thoại ở chân trang', 'Đổi số điện thoại cuối trang thành số mới giúp anh.', 'Thuộc hạng mục Website 6 trang, còn lượt sửa.', 'Website 6 trang', 'Minh Quân', 'Ngọc Lan', now() - interval '8 days' - interval '18 seconds');

  -- Người phụ trách mẫu: Minh Quân (hoặc tài khoản demo Member nếu có), Hải Yến, Ngọc Lan
  perform public.sync_demo_member();
end $$;

revoke execute on function public.reset_sample_data() from public, anon;
grant execute on function public.reset_sample_data() to authenticated;

-- Nạp dữ liệu mẫu lần đầu
select public.reset_sample_data();
