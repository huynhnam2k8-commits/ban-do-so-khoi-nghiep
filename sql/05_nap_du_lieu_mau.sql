-- Nạp dữ liệu minh họa một lần, khi cơ sở dữ liệu còn trống.
-- Trang tự gọi hàm này lúc mở lần đầu. Khi đã có bất kỳ mô hình nào, hàm không làm gì nữa.
-- Chỉ nhận hồ sơ minh họa (mã vd-…, minh_hoa = true), tối đa 60 hồ sơ.
create or replace function public.nap_du_lieu_mau(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform pg_advisory_xact_lock(260326);
  if exists (select 1 from public.mo_hinh_ds) then return 'da_co'; end if;
  if jsonb_typeof(p -> 'records') <> 'array' or jsonb_array_length(p -> 'records') > 60 then raise exception 'Dữ liệu mẫu không hợp lệ'; end if;
  perform set_config('rieng.he_thong', '1', true);
  insert into public.mo_hinh_ds (id, doc)
  select r ->> 'id', r - 'anh' || '{"anh": []}'::jsonb
    from jsonb_array_elements(p -> 'records') r
   where r ->> 'id' ~ '^vd-[0-9]{2}$' and (r ->> 'minh_hoa')::boolean and pg_column_size(r) < 20000
     and (r #>> '{lich_su,-1,du_lieu,xa_phuong}') in (select ten from public.xa_phuong);
  get diagnostics n = row_count;
  if not exists (select 1 from public.cau_hinh where khoa = 'tieu_diem') and jsonb_typeof(p -> 'tieu_diem') = 'array'
     and jsonb_array_length(p -> 'tieu_diem') <= 5 and pg_column_size(p -> 'tieu_diem') < 10000 then
    insert into public.cau_hinh (khoa, doc) values ('tieu_diem', p -> 'tieu_diem');
  end if;
  if not exists (select 1 from public.cau_hinh where khoa = 'media') then
    insert into public.cau_hinh (khoa, doc) values ('media', '{"gioi_thieu": "", "bai_hoc": {}}');
  end if;
  if not exists (select 1 from public.booking_qc) and jsonb_typeof(p -> 'booking') = 'array' and jsonb_array_length(p -> 'booking') <= 3 then
    insert into public.booking_qc (id, doc)
    select b ->> 'id', b from jsonb_array_elements(p -> 'booking') b
     where b ->> 'id' ~ '^qc-[0-9]$' and (b ->> 'minh_hoa')::boolean and pg_column_size(b) < 3000;
  end if;
  perform set_config('rieng.he_thong', '', true);
  return 'da_nap ' || n;
end $$;
grant execute on function public.nap_du_lieu_mau(jsonb) to anon, authenticated;
