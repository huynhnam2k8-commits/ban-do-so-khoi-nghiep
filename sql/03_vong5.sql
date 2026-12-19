-- Vòng 5: chuẩn bị cấu trúc dữ liệu để Thành Đoàn triển khai cơ sở dữ liệu thật.
-- CHƯA chạy trên máy chủ. Chạy sau 01_schema.sql và 02_xa_phuong_seed.sql khi Thành Đoàn sẵn sàng.
-- Ánh xạ từ bản dùng thử (localStorage) sang bảng: xem docs/CSDL_SAN_SANG.md

-- 1. Phân cấp: TP → Xã/Phường (bảng xa_phuong đã có) → Đơn vị cơ sở (CUhoi) → mô hình
create table public.don_vi (
  id text primary key,                                   -- ví dụ: phuong-ninh-kieu-1
  ten text not null check (char_length(btrim(ten)) between 2 and 120),
  xa_phuong text not null references public.xa_phuong (ten),
  sdt_lien_he text check (char_length(sdt_lien_he) <= 20),
  tao_luc timestamptz not null default now()
);
create index don_vi_xa on public.don_vi (xa_phuong);

-- 2. Vai trò 5 cấp và phạm vi phụ trách (thay cho vai_tro 2 mức ở ho_so)
alter table public.ho_so drop constraint if exists ho_so_vai_tro_check;
alter table public.ho_so add constraint ho_so_vai_tro_check
  check (vai_tro in ('thanh_nien', 'cuhoi', 'cbql_xa', 'cbql_tp', 'quan_ly'));
create table public.pham_vi (
  user_id uuid not null references auth.users (id) on delete cascade,
  xa_phuong text references public.xa_phuong (ten),     -- CBQL Xã/Phường
  don_vi text references public.don_vi (id),            -- CUhoi
  constraint mot_loai check ((xa_phuong is null) <> (don_vi is null)),
  primary key (user_id, xa_phuong, don_vi)
);

-- 3. Trường mới trên phiếu (mỗi lần cập nhật là một dòng, giữ lịch sử như cũ)
alter table public.phieu
  add column don_vi text references public.don_vi (id),
  add column sdt_cong_khai text check (char_length(sdt_cong_khai) <= 20),
  add column zalo boolean not null default false,
  add column hien_sdt_lien_he boolean not null default false,
  add column cau_hoi_cuhoi text check (char_length(cau_hoi_cuhoi) <= 500),
  add column slogan text check (char_length(slogan) <= 80),
  add column cau_chuyen jsonb not null default '{}'::jsonb   -- {nguon_goc, nguoi_lam, dac_trung}, mỗi ý ≤ 400 ký tự
    check (jsonb_typeof(cau_chuyen) = 'object'),
  add column ghi_chu text check (char_length(ghi_chu) <= 300),
  add column nguoi_nhap text not null default 'thanh_nien' check (nguoi_nhap in ('thanh_nien', 'can_bo'));

-- 4. Trạng thái của cả mô hình (không theo từng lần cập nhật)
create table public.mo_hinh (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xac_minh text not null default 'cho_duyet' check (xac_minh in ('da_xac_minh', 'cho_duyet', 'can_bo_sung')),
  ghi_chu_duyet text check (char_length(ghi_chu_duyet) <= 500),
  luu_tru_luc timestamptz,                               -- bỏ tiệm: chuyển vào kho lưu trữ, không xóa
  luu_tru_ly_do text check (luu_tru_ly_do in ('Trả mặt bằng / Hết hợp đồng', 'Thiếu vốn duy trì', 'Doanh thu không hiệu quả', 'Chuyển đổi ngành nghề', 'Chủ cơ sở đổi nơi cư trú', 'Khác')),
  luu_tru_ghi_chu text check (char_length(luu_tru_ghi_chu) <= 500),
  noi_bat boolean not null default false,               -- đưa lên Tiêu điểm trang chủ
  luot_xem integer not null default 0 check (luot_xem >= 0),
  luot_lien_he integer not null default 0 check (luot_lien_he >= 0)
);

-- 5. Nhật ký đồng hành (hỗ trợ của cán bộ)
create table public.ho_tro (
  id bigint generated always as identity primary key,
  mo_hinh uuid not null references public.mo_hinh (user_id) on delete cascade,
  can_bo uuid references auth.users (id),
  loai text not null check (char_length(loai) <= 60),
  noi_dung text not null check (char_length(btrim(noi_dung)) between 2 and 1000),
  ket_qua text not null check (ket_qua in ('Đang xử lý', 'Đã giải quyết', 'Cần theo dõi thêm')),
  luc timestamptz not null default now()
);

-- 6. Tiêu điểm nổi bật (thông báo, sự kiện)
create table public.tieu_diem (
  id bigint generated always as identity primary key,
  loai text not null check (loai in ('thong_bao', 'su_kien')),
  tieu_de text not null check (char_length(btrim(tieu_de)) between 5 and 90),
  mo_ta text check (char_length(mo_ta) <= 200),
  link text check (link ~ '^https://'),
  an boolean not null default false,
  luc timestamptz not null default now()
);

-- 7. Booking quảng cáo (luôn gắn nhãn Tài trợ, chỉ CBQL Thành phố duyệt)
create table public.booking_qc (
  id bigint generated always as identity primary key,
  don_vi text not null check (char_length(btrim(don_vi)) between 3 and 100),
  sdt text not null check (char_length(sdt) <= 20),
  vi_tri text not null check (vi_tri in ('hero_spotlight', 'featured_card', 'map_top_card')),
  goi smallint not null check (goi in (7, 14, 30)),
  bat_dau date not null,
  tieu_de text not null check (char_length(btrim(tieu_de)) between 5 and 70),
  mo_ta text check (char_length(mo_ta) <= 200),
  link text check (link ~ '^https://'),
  anh_path text,                                         -- ảnh lưu ở Storage, ≤ 95 KB
  trang_thai text not null default 'cho_duyet' check (trang_thai in ('cho_duyet', 'da_duyet', 'tu_choi')),
  ghi_chu text check (char_length(ghi_chu) <= 300),
  luot_hien integer not null default 0,
  luot_bam integer not null default 0,
  luc timestamptz not null default now()
);

-- 8. Liên kết clip giới thiệu, clip hướng dẫn
create table public.media (
  khoa text primary key,                                 -- 'gioi_thieu' hoặc mã bài học, ví dụ 'tn-khai-bao'
  url text check (url ~ '^https://')
);

-- Bật RLS cho mọi bảng mới; chính sách chi tiết theo cấp viết khi Thành Đoàn chốt danh sách đơn vị.
alter table public.don_vi enable row level security;
alter table public.pham_vi enable row level security;
alter table public.mo_hinh enable row level security;
alter table public.ho_tro enable row level security;
alter table public.tieu_diem enable row level security;
alter table public.booking_qc enable row level security;
alter table public.media enable row level security;
