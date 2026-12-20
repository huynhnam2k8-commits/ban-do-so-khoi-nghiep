# Chuẩn bị cơ sở dữ liệu cho Thành Đoàn (mục 10)

Từ vòng 6, trang đã chạy trên Supabase (dự án `ban-do-thanh-nien-khoi-nghiep`, Singapore, gói miễn phí): `sql/04_supabase_chay_that.sql` (bảng `mo_hinh_ds`, `tai_khoan`, `cau_hinh`, `booking_qc`, RLS, ảnh trong Storage) và `sql/05_nap_du_lieu_mau.sql`. Bảng bên dưới là phương án tách cột chi tiết (`sql/03_vong5.sql`) để Thành Đoàn cân nhắc khi cần báo cáo bằng SQL; chưa áp dụng.

## Thành Đoàn cần cung cấp
1. Danh sách cán bộ được cấp tài khoản: họ tên, SĐT, cấp (CBQL Thành phố, CBQL Xã/Phường), địa bàn phụ trách.
2. Người đứng tên quản trị máy chủ và tên miền (mua ở bản 1.2).

## Ánh xạ dữ liệu
| Bản dùng thử (localStorage `ct_youth_startup_map_v2`) | Bảng trên máy chủ (`sql/`) |
|---|---|
| `records[].lich_su[].du_lieu` (mỗi lần cập nhật) | `phieu` (mỗi dòng một lần cập nhật) |
| `du_lieu.sdt_cong_khai`, `zalo`, `hien_sdt_lien_he`, `slogan`, `cau_chuyen` | cột mới của `phieu` (03_vong5.sql) |
| `du_lieu.cau_hoi_cuhoi` (tên cũ trong bản dùng thử) | `phieu.cau_hoi_can_bo` |
| `du_lieu.don_vi` (trường cũ, không còn dùng) | bỏ qua khi chuyển |
| `records[].xac_minh`, `ghi_chu_duyet`, `luu_tru`, `noi_bat`, `luot_xem`, `luot_lien_he` | `mo_hinh` |
| `records[].ho_tro` | `ho_tro` |
| `records[].anh` (ảnh trong IndexedDB) | Supabase Storage, đường dẫn lưu kèm hồ sơ |
| `tieu_diem` | `tieu_diem` |
| `booking` | `booking_qc` |
| `media` | `media` |
| Tài khoản dùng thử (`TK_THU` trong `js/app.js`) | `auth.users` + `ho_so.vai_tro` + `pham_vi` |

## Quyền theo cấp (đã chạy thử trên giao diện, cần viết lại thành chính sách RLS)
| Việc | Công khai (không đăng nhập) | Thanh niên | CBQL Xã/Phường | CBQL Thành phố |
|---|---|---|---|---|
| Xem bản đồ, gian hàng | mô hình đã xác minh, đồng ý công khai | như Công khai + hồ sơ của mình | xã, phường được giao | tất cả |
| SĐT công khai (nút Liên hệ mua) | ✓ nếu chủ cơ sở cho phép | ✓ | ✓ | ✓ |
| Sửa, bỏ tiệm | | hồ sơ của mình | xã, phường được giao | tất cả |
| Ghi hỗ trợ | | | ✓ | ✓ |
| Duyệt, khôi phục, xóa vĩnh viễn | | | ✓ | ✓ |
| Thống kê | đơn giản | đơn giản | đơn giản + chi tiết | đơn giản + chi tiết |
| Tiêu điểm, Booking quảng cáo, clip | | | | ✓ |

Người cùng cấp không sửa được địa bàn của nhau. Dữ liệu cũ xuất ra bằng **Cài đặt > Xuất bản sao lưu (JSON)** rồi nhập vào máy chủ theo bảng trên.
