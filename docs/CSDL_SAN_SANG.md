# Chuẩn bị cơ sở dữ liệu cho Thành Đoàn (mục 10)

Bản hiện tại lưu dữ liệu trên từng trình duyệt (localStorage, ảnh trong IndexedDB). Để chạy thật cần Thành Đoàn hỗ trợ một máy chủ cơ sở dữ liệu (đề xuất Supabase, gói miễn phí đủ cho giai đoạn đầu).

## Thành Đoàn cần cung cấp
1. Danh sách đơn vị cơ sở (CUhoi) của từng xã, phường: tên, xã/phường, SĐT liên hệ. Bản dùng thử đang tạm đặt 2 đơn vị minh họa mỗi xã, phường.
2. Danh sách cán bộ được cấp tài khoản: họ tên, SĐT, cấp (CBQL Thành phố, CBQL Xã/Phường, CUhoi), địa bàn phụ trách.
3. Người đứng tên quản trị máy chủ và tên miền (mua ở bản 1.2).

## Ánh xạ dữ liệu
| Bản dùng thử (localStorage `ct_youth_startup_map_v2`) | Bảng trên máy chủ (`sql/`) |
|---|---|
| `records[].lich_su[].du_lieu` (mỗi lần cập nhật) | `phieu` (mỗi dòng một lần cập nhật) |
| `du_lieu.don_vi`, `sdt_cong_khai`, `zalo`, `hien_sdt_lien_he`, `cau_hoi_cuhoi`, `slogan`, `cau_chuyen` | cột mới của `phieu` (03_vong5.sql) |
| `records[].xac_minh`, `ghi_chu_duyet`, `luu_tru`, `noi_bat`, `luot_xem`, `luot_lien_he` | `mo_hinh` |
| `records[].ho_tro` | `ho_tro` |
| `records[].anh` (ảnh trong IndexedDB) | Supabase Storage, đường dẫn lưu kèm hồ sơ |
| `tieu_diem` | `tieu_diem` |
| `booking` | `booking_qc` |
| `media` | `media` |
| Tài khoản dùng thử (`TK_THU` trong `js/app.js`) | `auth.users` + `ho_so.vai_tro` + `pham_vi` |

## Quyền theo cấp (đã chạy thử trên giao diện, cần viết lại thành chính sách RLS)
| Việc | Thanh niên | CUhoi | CBQL Xã/Phường | CBQL Thành phố |
|---|---|---|---|---|
| Xem, sửa, bỏ tiệm | hồ sơ của mình | đơn vị mình | xã, phường được giao | tất cả |
| Ghi hỗ trợ | | ✓ | ✓ | ✓ |
| Duyệt, khôi phục, xóa vĩnh viễn | | | ✓ | ✓ |
| Thống kê | | đơn giản | đơn giản + chi tiết | đơn giản + chi tiết |
| Tiêu điểm, Booking quảng cáo, clip | | | | ✓ |

Người cùng cấp không sửa được địa bàn của nhau. Dữ liệu cũ xuất ra bằng **Cài đặt > Xuất bản sao lưu (JSON)** rồi nhập vào máy chủ theo bảng trên.
