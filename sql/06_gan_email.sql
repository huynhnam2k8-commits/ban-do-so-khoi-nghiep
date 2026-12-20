-- Vòng 6b: người dùng tự gắn email thật trong Tài khoản. Đồng bộ cột email của tai_khoan
-- với email đăng nhập hiện tại (lấy từ JWT của chính người gọi).
create or replace function public.dong_bo_email()
returns void language sql security definer set search_path = public as $$
  update public.tai_khoan set email = coalesce(auth.jwt() ->> 'email', email)
  where user_id = auth.uid();
$$;
revoke all on function public.dong_bo_email() from public, anon;
grant execute on function public.dong_bo_email() to authenticated;
