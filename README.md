# Bản đồ số Thanh niên khởi nghiệp Cần Thơ

Trang cho cấp quản lý nắm tình hình khởi nghiệp của thanh niên TP. Cần Thơ (gồm cả địa bàn Hậu Giang, Sóc Trăng cũ, 103 xã, phường).

Xem trang: https://huynhnam2k8-commits.github.io/ban-do-so-khoi-nghiep/

- **3 góc nhìn:** Cán bộ (xem đầy đủ, điểm sức khỏe, cảnh báo sớm, kiểm duyệt, nhật ký đồng hành), Thanh niên (khai báo, cập nhật, xem lịch sử của mình), Công khai (chỉ hồ sơ đã xác minh và chủ cơ sở đồng ý; luôn ẩn số điện thoại, ngày sinh đầy đủ, địa chỉ chi tiết, số tiền vay).
- **Phiếu khảo sát 3 bước** đủ 11 nội dung gốc, có định vị GPS hoặc chạm ghim trên bản đồ, ô đồng ý công khai, tự lưu nháp. Mỗi lần cập nhật lưu thành một mốc lịch sử, có so sánh thay đổi.
- **Bản đồ:** gom cụm, tô màu theo lĩnh vực, giai đoạn hoặc sức khỏe; bấm điểm xem cơ bản, "Xem thêm" mở hồ sơ đầy đủ.
- **Thống kê:** 6 chỉ số, nhận định nhanh, biểu đồ lọc chéo, bảng sắp xếp được, xuất CSV, in báo cáo.
- **Vòng 5 (ý kiến anh Thọ):** nút Sửa (cập nhật, bỏ tiệm vào kho lưu trữ có Hoàn tác, xóa vĩnh viễn cho CBQL), Lọc theo tính chất nhiều trường, SĐT công khai, phân cấp CBQL Thành phố, CBQL Xã/Phường, Thanh niên và người xem Công khai với 4 tài khoản dùng thử, thống kê đơn giản cho người xem Công khai và chi tiết cho CBQL, gian hàng số và câu chuyện sản phẩm, nút Liên hệ mua hiện SĐT có đếm lượt, Tiêu điểm nổi bật, Booking quảng cáo có kiểm duyệt và nhãn Tài trợ, khung clip giới thiệu và thư viện hướng dẫn, giao diện nét Cần Thơ. Cấu trúc dữ liệu cho Thành Đoàn: `sql/03_vong5.sql`, `docs/CSDL_SAN_SANG.md`.
- Dữ liệu hiện là **dữ liệu minh họa** (`data/du-lieu-minh-hoa.json`), lưu trên trình duyệt (`js/store.js`). Cơ sở dữ liệu Supabase cho bản chạy thật ở `sql/`.
