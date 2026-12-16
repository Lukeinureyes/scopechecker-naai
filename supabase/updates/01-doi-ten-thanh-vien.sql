-- Cập nhật 16/12/2026: thêm chức năng trưởng nhóm đổi tên thành viên.
-- Dành cho kho dữ liệu đã chạy supabase/setup.sql trước ngày này. Chạy file này KHÔNG xóa hay đặt lại dữ liệu.
-- (supabase/setup.sql đã có sẵn phần này cho kho dữ liệu mới.)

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

revoke execute on function public.rename_member(text, text) from public, anon;
grant execute on function public.rename_member(text, text) to authenticated, service_role;
