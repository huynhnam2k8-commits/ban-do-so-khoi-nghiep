-- Bản đồ số Thanh niên khởi nghiệp Cần Thơ: lược đồ dữ liệu
-- Thanh niên tự khai phiếu; mỗi lần cập nhật là một dòng mới trong bảng phieu (giữ nguyên lịch sử).
-- Người quản lý (vai_tro = 'quan_ly') đọc được mọi phiếu; thanh niên chỉ đọc phiếu của mình.

-- Danh mục 103 xã, phường theo Nghị quyết 1668/NQ-UBTVQH15 (hiệu lực từ 01/7/2025)
create table public.xa_phuong (
  ten text primary key,
  loai text not null check (loai in ('phường', 'xã')),
  thu_tu smallint not null,
  truoc_day text not null default ''
);

create table public.ho_so (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sdt text not null unique,
  ho_ten text not null default '',
  vai_tro text not null default 'thanh_nien' check (vai_tro in ('thanh_nien', 'quan_ly')),
  dong_y_luc timestamptz,
  tao_luc timestamptz not null default now()
);

create table public.phieu (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tao_luc timestamptz not null default now(),
  ho_ten text not null check (char_length(btrim(ho_ten)) between 2 and 120),
  chuc_vu text check (char_length(chuc_vu) <= 120),
  ngay_sinh date not null check (ngay_sinh > date '1940-01-01'),
  xa_phuong text not null references public.xa_phuong (ten),
  dia_chi text check (char_length(dia_chi) <= 300),
  vi_do double precision check (vi_do between 8.5 and 11.0),
  kinh_do double precision check (kinh_do between 104.5 and 107.0),
  do_chinh_xac real check (do_chinh_xac >= 0),
  nguon_vi_tri text check (nguon_vi_tri in ('gps', 'ban_do')),
  ten_mo_hinh text not null check (char_length(btrim(ten_mo_hinh)) between 2 and 200),
  loai_hinh text not null check (char_length(loai_hinh) <= 80),
  linh_vuc text not null check (char_length(linh_vuc) <= 80),
  san_pham text not null check (char_length(btrim(san_pham)) between 2 and 500),
  von_dau_tu numeric(14, 2) check (von_dau_tu >= 0),
  vay_nhcsxh text not null check (vay_nhcsxh in ('da_vay', 'du_kien', 'chua_co_nhu_cau')),
  so_tien_vay numeric(14, 2) check (so_tien_vay >= 0),
  kho_khan text[] not null default '{}' check (cardinality(kho_khan) <= 20),
  kho_khan_khac text check (char_length(kho_khan_khac) <= 1000),
  thuan_loi text[] not null default '{}' check (cardinality(thuan_loi) <= 20),
  thuan_loi_khac text check (char_length(thuan_loi_khac) <= 1000),
  kien_nghi text[] not null default '{}' check (cardinality(kien_nghi) <= 20),
  kien_nghi_khac text check (char_length(kien_nghi_khac) <= 1000),
  constraint vi_tri_du_cap check ((vi_do is null) = (kinh_do is null)),
  constraint so_tien_khi_vay check (vay_nhcsxh = 'chua_co_nhu_cau' or so_tien_vay is not null)
);

create index phieu_user_moi_nhat on public.phieu (user_id, tao_luc desc, id desc);

-- Có phải người quản lý không (security definer để chính sách trên ho_so không tự gọi lại mình)
create function public.la_quan_ly()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.ho_so
    where user_id = (select auth.uid()) and vai_tro = 'quan_ly'
  );
$$;

-- Tạo hồ sơ khi có tài khoản mới; vai trò luôn bắt đầu là thanh niên
create function public.tao_ho_so()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.ho_so (user_id, sdt, ho_ten, dong_y_luc)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'sdt', ''), split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'ho_ten', ''),
    nullif(new.raw_user_meta_data ->> 'dong_y_luc', '')::timestamptz
  );
  return new;
end;
$$;

create trigger tao_ho_so
after insert on auth.users
for each row execute function public.tao_ho_so();

-- Phiếu mới nhất của mỗi thanh niên (chạy với quyền người gọi nên vẫn theo RLS)
create view public.phieu_moi_nhat
with (security_invoker = true) as
select distinct on (p.user_id) p.*, h.sdt
from public.phieu p
join public.ho_so h on h.user_id = p.user_id
order by p.user_id, p.tao_luc desc, p.id desc;

-- Quyền truy cập
alter table public.xa_phuong enable row level security;
alter table public.ho_so enable row level security;
alter table public.phieu enable row level security;

create policy "Mọi người đọc danh mục xã phường" on public.xa_phuong
  for select to anon, authenticated using (true);

create policy "Đọc hồ sơ của mình, quản lý đọc tất cả" on public.ho_so
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.la_quan_ly()));

create policy "Thêm phiếu của chính mình" on public.phieu
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Đọc phiếu của mình, quản lý đọc tất cả" on public.phieu
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.la_quan_ly()));

revoke all on public.xa_phuong, public.ho_so, public.phieu, public.phieu_moi_nhat from anon, authenticated;
grant select on public.xa_phuong to anon, authenticated;
grant select on public.ho_so to authenticated;
grant select, insert on public.phieu to authenticated;
grant select on public.phieu_moi_nhat to authenticated;

-- Người quản lý cấp hoặc thu hồi quyền quản lý theo số điện thoại
create function public.cap_quyen_quan_ly(p_sdt text, p_la_quan_ly boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.la_quan_ly() then
    raise exception 'Chỉ người quản lý mới cấp được quyền' using errcode = '42501';
  end if;
  select user_id into v_id from public.ho_so where sdt = p_sdt;
  if v_id is null then
    return 'khong_tim_thay';
  end if;
  if v_id = (select auth.uid()) and not p_la_quan_ly then
    return 'khong_tu_thu_hoi';
  end if;
  update public.ho_so
  set vai_tro = case when p_la_quan_ly then 'quan_ly' else 'thanh_nien' end
  where user_id = v_id;
  return 'ok';
end;
$$;

-- Thanh niên tự xóa tài khoản; phiếu và hồ sơ bị xóa theo (on delete cascade)
create function public.xoa_tai_khoan()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Chưa đăng nhập' using errcode = '42501';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke execute on function public.la_quan_ly(), public.cap_quyen_quan_ly(text, boolean), public.xoa_tai_khoan(), public.tao_ho_so() from public, anon;
grant execute on function public.la_quan_ly(), public.cap_quyen_quan_ly(text, boolean), public.xoa_tai_khoan() to authenticated;
