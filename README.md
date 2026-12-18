# Bản đồ số Thanh niên khởi nghiệp TP. Cần Thơ

Trang cho cấp quản lý xem tình hình khởi nghiệp của thanh niên thành phố Cần Thơ: bản đồ các dự án, thẻ số liệu, thống kê theo lĩnh vực, địa bàn và giai đoạn, thẻ thông tin từng dự án lấy từ phiếu khảo sát.

Xem trang: https://huynhnam2k8-commits.github.io/ban-do-so-khoi-nghiep/

- Dữ liệu dự án hiện là **ví dụ minh họa** (`data/du-lieu-minh-hoa.json`, sinh bằng `tools/make_sample.py`), chưa phải kết quả khảo sát thật.
- Danh mục 103 xã, phường (`data/xa-phuong.json`) theo Nghị quyết 1668/NQ-UBTVQH15, hiệu lực từ 01/7/2025.
- Khung phiếu khảo sát nằm ở `js/khung.js`. Thêm câu hỏi chi tiết vào đây thì thẻ dự án tự hiện theo.
- Cơ sở dữ liệu cho phần thanh niên tự khai phiếu (Supabase) ở `sql/`.
