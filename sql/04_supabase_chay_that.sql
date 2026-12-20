-- Vòng 6: chạy thật trên Supabase. Dữ liệu dùng chung, đăng nhập thật bằng Supabase Auth.
-- Mỗi mô hình lưu thành một tài liệu JSON (giống bản trên trình duyệt) để giữ nguyên mọi chức năng vòng 5.
-- Quyền theo cấp và địa bàn được kiểm tra trên máy chủ (RLS + trigger), không chỉ trên trang.
-- Bảng cũ ho_so, phieu (01_schema.sql) giữ nguyên, không dùng nữa.
-- Tài khoản: người dùng tự đăng ký bằng email và mật khẩu của mình (Supabase Auth),
-- rồi CBQL cấp vai trò. Không ai khác biết mật khẩu, không ghi mật khẩu trong mã.

create schema if not exists rieng;           -- hàm nội bộ, không mở ra API
revoke all on schema rieng from public, anon, authenticated;

-- 1. Tài khoản và phân quyền
create table public.tai_khoan (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ten_dang_nhap text not null unique check (ten_dang_nhap ~ '^[a-z0-9][a-z0-9._-]{2,40}$'),
  ho_ten text not null default '' check (char_length(ho_ten) <= 120),
  email text not null default '',
  vai text not null default 'cho_cap' check (vai in ('cho_cap', 'youth', 'cbql_ward', 'cbql_city')),
  xa text[] not null default '{}',
  tao_luc timestamptz not null default now(),
  tao_boi uuid references auth.users (id) on delete set null
);
alter table public.tai_khoan enable row level security;


create or replace function public.vai_hien_tai() returns text
language sql stable security definer set search_path = '' as
$$ select vai from public.tai_khoan where user_id = auth.uid() $$;
create or replace function public.xa_hien_tai() returns text[]
language sql stable security definer set search_path = '' as
$$ select coalesce((select xa from public.tai_khoan where user_id = auth.uid()), '{}') $$;
revoke execute on function public.vai_hien_tai(), public.xa_hien_tai() from public, anon;
grant execute on function public.vai_hien_tai(), public.xa_hien_tai() to authenticated;

create policy tk_xem on public.tai_khoan for select to authenticated using (
  user_id = auth.uid()
  or public.vai_hien_tai() = 'cbql_city'
  or (public.vai_hien_tai() = 'cbql_ward' and vai in ('youth', 'cho_cap'))
);
-- ghi tài khoản chỉ qua các hàm bên dưới

-- 2. Mô hình (mỗi dòng một tài liệu JSON đầy đủ: lịch sử phiếu, hỗ trợ, duyệt, kho lưu trữ, ảnh)
create table public.mo_hinh_ds (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  doc jsonb not null check (jsonb_typeof(doc) = 'object' and jsonb_typeof(doc -> 'lich_su') = 'array' and pg_column_size(doc) < 400000),
  xa_phuong text not null references public.xa_phuong (ten),
  chu uuid references auth.users (id) on delete set null,
  cong_khai boolean not null default false,
  luu_tru boolean not null default false,
  cap_nhat timestamptz not null default now()
);
create index mo_hinh_ds_xa on public.mo_hinh_ds (xa_phuong);
create index mo_hinh_ds_chu on public.mo_hinh_ds (chu);
alter table public.mo_hinh_ds enable row level security;

-- Cột tính từ tài liệu, và luật không cho tự nâng quyền qua API
create or replace function rieng.mo_hinh_truoc_ghi() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v text := public.vai_hien_tai();
  qua_api boolean := coalesce(auth.role(), '') in ('authenticated', 'anon')
                     and coalesce(current_setting('rieng.he_thong', true), '') <> '1';
  n_cu int; tien_to jsonb;
begin
  new.doc := jsonb_set(new.doc, '{id}', to_jsonb(new.id));
  if jsonb_array_length(new.doc -> 'lich_su') < 1 then raise exception 'Hồ sơ phải có ít nhất một phiếu'; end if;
  new.xa_phuong := new.doc #>> '{lich_su,-1,du_lieu,xa_phuong}';
  new.luu_tru := coalesce(jsonb_typeof(new.doc -> 'luu_tru') = 'object', false);
  new.cong_khai := not new.luu_tru and coalesce(new.doc ->> 'xac_minh' = 'da_xac_minh', false)
                   and coalesce((new.doc #>> '{lich_su,-1,du_lieu,dong_y_cong_khai}')::boolean, false);
  new.cap_nhat := now();
  if not qua_api then return new; end if;

  if tg_op = 'INSERT' then
    -- chủ hồ sơ: thanh niên tự khai là chủ; cán bộ khai thay thì gắn chủ sau bằng cap_quyen
    new.chu := case when v in ('youth', 'cho_cap') then auth.uid() else null end;
    if v in ('youth', 'cho_cap') then
      new.doc := new.doc || jsonb_build_object('xac_minh', 'cho_duyet', 'ghi_chu_duyet', '', 'ho_tro', '[]'::jsonb);
    end if;
    if v is distinct from 'cbql_city' then new.doc := new.doc || '{"noi_bat": false}'::jsonb; end if;
    new.doc := new.doc || '{"luot_xem": 0, "luot_lien_he": 0}'::jsonb;
    new.cong_khai := false;
    return new;
  end if;

  -- UPDATE: bộ đếm chỉ tăng qua hàm tang_luot
  new.doc := new.doc || jsonb_build_object('luot_xem', old.doc -> 'luot_xem', 'luot_lien_he', old.doc -> 'luot_lien_he');
  -- lịch sử phiếu chỉ được thêm, không sửa, không xóa mốc cũ
  n_cu := jsonb_array_length(old.doc -> 'lich_su');
  select coalesce(jsonb_agg(e order by i), '[]'::jsonb) into tien_to
    from jsonb_array_elements(new.doc -> 'lich_su') with ordinality t(e, i) where i <= n_cu;
  if tien_to <> old.doc -> 'lich_su' then raise exception 'Không được sửa hoặc xóa lịch sử phiếu cũ'; end if;
  new.chu := old.chu;
  if v is distinct from 'cbql_city' and coalesce((new.doc ->> 'noi_bat')::boolean, false)
     and not coalesce((old.doc ->> 'noi_bat')::boolean, false) then
    raise exception 'Chỉ CBQL Thành phố đưa lên Tiêu điểm';
  end if;
  if v in ('youth', 'cho_cap') then
    if (new.doc -> 'ho_tro') is distinct from (old.doc -> 'ho_tro')
       or (new.doc -> 'ghi_chu_duyet') is distinct from (old.doc -> 'ghi_chu_duyet') then
      raise exception 'Thanh niên không sửa được phần duyệt và hỗ trợ';
    end if;
    if (new.doc ->> 'xac_minh') is distinct from (old.doc ->> 'xac_minh')
       and not (old.doc ->> 'xac_minh' = 'can_bo_sung' and new.doc ->> 'xac_minh' = 'cho_duyet') then
      raise exception 'Thanh niên không tự duyệt hồ sơ';
    end if;
    -- gửi phiếu mới sau khi đã duyệt thì chờ duyệt lại; bỏ tiệm thì được, khôi phục chỉ trong 15 phút (nút Hoàn tác)
    if old.luu_tru and not new.luu_tru
       and coalesce((old.doc #>> '{luu_tru,luc}')::timestamptz, 'epoch') < now() - interval '15 minutes' then
      raise exception 'Chỉ CBQL Xã/Phường trở lên khôi phục được hồ sơ trong kho lưu trữ';
    end if;
  end if;
  return new;
end $$;
create trigger mo_hinh_truoc_ghi before insert or update on public.mo_hinh_ds
  for each row execute function rieng.mo_hinh_truoc_ghi();

create policy mh_xem on public.mo_hinh_ds for select to authenticated using (
  public.vai_hien_tai() = 'cbql_city'
  or (public.vai_hien_tai() = 'cbql_ward' and xa_phuong = any (public.xa_hien_tai()))
  or chu = auth.uid()
);
create policy mh_them on public.mo_hinh_ds for insert to authenticated with check (
  public.vai_hien_tai() = 'cbql_city'
  or (public.vai_hien_tai() = 'cbql_ward' and xa_phuong = any (public.xa_hien_tai()))
  or (public.vai_hien_tai() in ('youth', 'cho_cap') and chu = auth.uid()
      and not exists (select 1 from public.mo_hinh_ds m where m.chu = auth.uid()))
);
create policy mh_sua on public.mo_hinh_ds for update to authenticated using (
  public.vai_hien_tai() = 'cbql_city'
  or (public.vai_hien_tai() = 'cbql_ward' and xa_phuong = any (public.xa_hien_tai()))
  or (public.vai_hien_tai() in ('youth', 'cho_cap') and chu = auth.uid())
) with check (
  public.vai_hien_tai() = 'cbql_city'
  or (public.vai_hien_tai() = 'cbql_ward' and xa_phuong = any (public.xa_hien_tai()))
  or (public.vai_hien_tai() in ('youth', 'cho_cap') and chu = auth.uid())
);
create policy mh_xoa on public.mo_hinh_ds for delete to authenticated using (
  public.vai_hien_tai() = 'cbql_city'
  or (public.vai_hien_tai() = 'cbql_ward' and xa_phuong = any (public.xa_hien_tai()))
);

-- Bản công khai: chỉ mô hình đã xác minh, đồng ý công khai, chưa bỏ tiệm; bỏ hết thông tin riêng
create or replace function rieng.lam_sach(d jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare s jsonb := d #> '{lich_su,-1}'; du jsonb;
begin
  du := (s -> 'du_lieu') - array['sdt', 'so_tien_vay', 'kho_khan', 'kho_khan_khac', 'thuan_loi', 'thuan_loi_khac',
          'kien_nghi', 'kien_nghi_khac', 'cau_hoi_cuhoi', 'dia_chi', 'don_vi'];
  -- chỉ giữ năm sinh để hiện nhóm tuổi
  if du ? 'ngay_sinh' then du := du || jsonb_build_object('ngay_sinh', left(du ->> 'ngay_sinh', 4) || '-07-01'); end if;
  if not coalesce((du ->> 'hien_sdt_lien_he')::boolean, false) then du := du - 'sdt_cong_khai'; end if;
  return jsonb_build_object(
    'id', d -> 'id', 'minh_hoa', d -> 'minh_hoa', 'tao_luc', d -> 'tao_luc', 'xac_minh', d -> 'xac_minh',
    'ghi_chu_duyet', '', 'ho_tro', '[]'::jsonb, 'luu_tru', null, 'noi_bat', coalesce(d -> 'noi_bat', 'false'::jsonb),
    'luot_xem', coalesce(d -> 'luot_xem', '0'::jsonb), 'luot_lien_he', coalesce(d -> 'luot_lien_he', '0'::jsonb),
    'anh', coalesce(d -> 'anh', '[]'::jsonb), 'rut_gon', true,
    'lich_su', jsonb_build_array(jsonb_build_object('luc', s -> 'luc', 'nguoi', s -> 'nguoi', 'ghi_chu', '', 'du_lieu', du)));
end $$;

create or replace function public.ds_cong_khai() returns jsonb
language sql stable security definer set search_path = '' as
$$ select coalesce(jsonb_agg(rieng.lam_sach(doc) order by id), '[]'::jsonb) from public.mo_hinh_ds where cong_khai $$;
grant execute on function public.ds_cong_khai() to anon, authenticated;

create or replace function public.tang_luot(p_id text, p_loai text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_loai not in ('luot_xem', 'luot_lien_he') then return; end if;
  perform set_config('rieng.he_thong', '1', true);
  update public.mo_hinh_ds
     set doc = jsonb_set(doc, array[p_loai], to_jsonb(coalesce((doc ->> p_loai)::int, 0) + 1))
   where id = p_id and not luu_tru;
  perform set_config('rieng.he_thong', '', true);
end $$;
grant execute on function public.tang_luot(text, text) to anon, authenticated;

-- 3. Cấu hình chung: Tiêu điểm, clip
create table public.cau_hinh (
  khoa text primary key check (khoa in ('tieu_diem', 'media')),
  doc jsonb not null,
  cap_nhat timestamptz not null default now()
);
alter table public.cau_hinh enable row level security;
create policy ch_xem on public.cau_hinh for select to anon, authenticated using (true);
create policy ch_them on public.cau_hinh for insert to authenticated with check (public.vai_hien_tai() = 'cbql_city');
create policy ch_sua on public.cau_hinh for update to authenticated
  using (public.vai_hien_tai() = 'cbql_city') with check (public.vai_hien_tai() = 'cbql_city');

-- 4. Booking quảng cáo: ai cũng gửi được (qua hàm), CBQL Thành phố duyệt
create table public.booking_qc (
  id text primary key,
  doc jsonb not null check (pg_column_size(doc) < 20000),
  tao_luc timestamptz not null default now()
);
alter table public.booking_qc enable row level security;
create policy qc_xem on public.booking_qc for select to authenticated using (public.vai_hien_tai() = 'cbql_city');
create policy qc_sua on public.booking_qc for update to authenticated
  using (public.vai_hien_tai() = 'cbql_city') with check (public.vai_hien_tai() = 'cbql_city');

create or replace function public.gui_booking(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id text := 'qc-' || to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint) || substr(md5(random()::text), 1, 4);
  d jsonb;
begin
  if (select count(*) from public.booking_qc where tao_luc > now() - interval '1 hour') > 30 then
    raise exception 'Đang có nhiều đăng ký, hãy thử lại sau';
  end if;
  d := jsonb_build_object(
    'id', v_id, 'don_vi', left(coalesce(p ->> 'don_vi', ''), 100), 'sdt', left(coalesce(p ->> 'sdt', ''), 20),
    'vi_tri', case when p ->> 'vi_tri' in ('hero_spotlight', 'featured_card', 'map_top_card') then p ->> 'vi_tri' else 'hero_spotlight' end,
    'goi', case when (p ->> 'goi') in ('7', '14', '30') then (p ->> 'goi')::int else 7 end,
    'tieu_de', left(coalesce(p ->> 'tieu_de', ''), 80), 'mo_ta', left(coalesce(p ->> 'mo_ta', ''), 200),
    'link', case when coalesce(p ->> 'link', '') ~ '^https://' then left(p ->> 'link', 300) else '' end,
    'bat_dau', case when coalesce(p ->> 'bat_dau', '') ~ '^\d{4}-\d{2}-\d{2}$' then p ->> 'bat_dau' else to_char(now(), 'YYYY-MM-DD') end,
    'anh', case when coalesce(p ->> 'anh', '') ~ '^qc/[a-z0-9-]+\.(webp|jpg|png)$' then p ->> 'anh' else '' end,
    'trang_thai', 'cho_duyet', 'luc', now(), 'xem', 0, 'bam', 0);
  if char_length(btrim(d ->> 'don_vi')) < 3 or char_length(btrim(d ->> 'tieu_de')) < 5 then
    raise exception 'Thiếu tên đơn vị hoặc tiêu đề';
  end if;
  insert into public.booking_qc (id, doc) values (v_id, d);
  return v_id;
end $$;
grant execute on function public.gui_booking(jsonb) to anon, authenticated;

create or replace function public.qc_cong_khai() returns jsonb
language sql stable security definer set search_path = '' as
$$ select coalesce(jsonb_agg(doc - 'ghi_chu' - 'sdt' order by tao_luc desc), '[]'::jsonb)
     from public.booking_qc where doc ->> 'trang_thai' = 'da_duyet' $$;
grant execute on function public.qc_cong_khai() to anon, authenticated;

create or replace function public.tang_qc(p_id text, p_loai text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_loai not in ('xem', 'bam') then return; end if;
  update public.booking_qc set doc = jsonb_set(doc, array[p_loai], to_jsonb(coalesce((doc ->> p_loai)::int, 0) + 1))
   where id = p_id and doc ->> 'trang_thai' = 'da_duyet';
end $$;
grant execute on function public.tang_qc(text, text) to anon, authenticated;

-- 5. Tài khoản: tự đăng ký, CBQL cấp vai trò
-- Sau khi đăng ký Supabase Auth, trang gọi hàm này để tạo hồ sơ tài khoản (chưa có quyền gì)
create or replace function public.dang_ky_ho_so(p_ten text, p_ho_ten text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  p_ten := lower(btrim(coalesce(p_ten, '')));
  if p_ten !~ '^[a-z0-9][a-z0-9._-]{2,40}$' then raise exception 'Tên đăng nhập chỉ gồm chữ thường không dấu, số, dấu chấm, gạch (3 đến 41 ký tự)'; end if;
  if exists (select 1 from public.tai_khoan where ten_dang_nhap = p_ten and user_id <> auth.uid()) then raise exception 'Tên đăng nhập này đã có người dùng'; end if;
  insert into public.tai_khoan (user_id, ten_dang_nhap, ho_ten, email)
  values (auth.uid(), p_ten, left(btrim(coalesce(p_ho_ten, '')), 120), coalesce(auth.jwt() ->> 'email', ''))
  on conflict (user_id) do update set ten_dang_nhap = excluded.ten_dang_nhap, ho_ten = excluded.ho_ten, email = excluded.email;
end $$;
revoke execute on function public.dang_ky_ho_so(text, text) from public, anon;
grant execute on function public.dang_ky_ho_so(text, text) to authenticated;

-- CBQL Thành phố cấp mọi vai trò; CBQL Xã/Phường cấp vai Thanh niên gắn với hồ sơ trong xã, phường của mình
create or replace function public.cap_quyen(p_user uuid, p_vai text, p_xa text[], p_ho_so text) returns void
language plpgsql security definer set search_path = '' as $$
declare v text := public.vai_hien_tai(); xa_me text[] := public.xa_hien_tai(); t public.tai_khoan; xa_hs text;
begin
  select * into t from public.tai_khoan where user_id = p_user;
  if t.user_id is null then raise exception 'Không có tài khoản này'; end if;
  if p_vai not in ('cho_cap', 'youth', 'cbql_ward', 'cbql_city') then raise exception 'Vai trò không hợp lệ'; end if;
  if p_user = auth.uid() then raise exception 'Không tự đổi quyền của chính mình'; end if;
  if p_ho_so is not null and p_ho_so <> '' then
    select xa_phuong into xa_hs from public.mo_hinh_ds where id = p_ho_so;
    if xa_hs is null then raise exception 'Không tìm thấy hồ sơ cần gắn'; end if;
  end if;
  if v = 'cbql_city' then null;
  elsif v = 'cbql_ward' and t.vai in ('cho_cap', 'youth') and p_vai in ('youth', 'cho_cap')
        and (p_vai = 'cho_cap' or xa_hs = any (xa_me)) then null;
  else raise exception 'Tài khoản của bạn không cấp được quyền này';
  end if;
  if p_vai = 'cbql_ward' and coalesce(array_length(p_xa, 1), 0) = 0 then raise exception 'Chọn xã, phường phụ trách'; end if;
  if p_vai = 'cbql_ward' and exists (select 1 from unnest(p_xa) x where x not in (select ten from public.xa_phuong)) then raise exception 'Tên xã, phường không đúng'; end if;
  update public.tai_khoan set vai = p_vai,
    xa = case when p_vai = 'cbql_ward' then p_xa when p_vai = 'youth' and xa_hs is not null then array[xa_hs] else '{}' end,
    tao_boi = auth.uid()
  where user_id = p_user;
  perform set_config('rieng.he_thong', '1', true);
  if p_vai not in ('youth', 'cho_cap') then update public.mo_hinh_ds set chu = null where chu = p_user; end if;
  if xa_hs is not null then
    update public.mo_hinh_ds set chu = null where chu = p_user and id <> p_ho_so;
    update public.mo_hinh_ds set chu = p_user where id = p_ho_so;
  end if;
  perform set_config('rieng.he_thong', '', true);
end $$;
revoke execute on function public.cap_quyen(uuid, text, text[], text) from public, anon;
grant execute on function public.cap_quyen(uuid, text, text[], text) to authenticated;

-- 6. Ảnh cơ sở trên Supabase Storage (thư mục theo người tải lên; ảnh quảng cáo của khách ở thư mục qc)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('anh', 'anh', true, 400000, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
create policy anh_tai_len on storage.objects for insert to authenticated
  with check (bucket_id = 'anh' and (storage.foldername(name))[1] = auth.uid()::text);
create policy anh_qc_tai_len on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'anh' and (storage.foldername(name))[1] = 'qc');
create policy anh_xoa on storage.objects for delete to authenticated
  using (bucket_id = 'anh' and ((storage.foldername(name))[1] = auth.uid()::text or public.vai_hien_tai() = 'cbql_city'));
