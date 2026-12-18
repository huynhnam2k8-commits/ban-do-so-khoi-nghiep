// Khung phiếu khảo sát: một nơi duy nhất định nghĩa các trường.
// Thẻ dự án, bộ lọc và (sau này) form nhập phiếu đều đọc từ đây.
// Thêm câu hỏi chi tiết: thêm một mục vào KHUNG, khóa `id` trùng tên cột trong cơ sở dữ liệu
// (hoặc lưu trong cột chi_tiet dạng JSON).

export const LINH_VUC = [
  'Nông nghiệp công nghệ cao',
  'Chế biến nông sản, thực phẩm',
  'Thủy sản',
  'Du lịch, dịch vụ',
  'Thương mại, bán hàng online',
  'Công nghệ, chuyển đổi số',
  'Thủ công mỹ nghệ',
];

// Có thứ tự: từ ý tưởng đến mở rộng
export const GIAI_DOAN = ['Ý tưởng', 'Thử nghiệm', 'Đang hoạt động', 'Mở rộng'];

export const LOAI_HINH = ['Hộ kinh doanh', 'Doanh nghiệp', 'Hợp tác xã', 'Tổ hợp tác', 'Chưa đăng ký kinh doanh'];

export const VAY = { da_vay: 'Đã vay', du_kien: 'Dự kiến vay', chua_co_nhu_cau: 'Chưa có nhu cầu' };

export const KIEN_NGHI = ['Hỗ trợ vốn vay ưu đãi', 'Đào tạo, tập huấn', 'Kết nối tiêu thụ', 'Hỗ trợ thủ tục, pháp lý', 'Quảng bá, chuyển đổi số', 'Hỗ trợ mặt bằng'];
export const KHO_KHAN = ['Thiếu vốn', 'Khó tìm đầu ra', 'Thiếu kỹ năng quản lý', 'Thiếu lao động', 'Thủ tục pháp lý', 'Thời tiết, dịch bệnh', 'Giá nguyên liệu biến động'];
export const THUAN_LOI = ['Được Đoàn, Hội hỗ trợ', 'Chính sách của địa phương', 'Nguyên liệu tại chỗ', 'Gia đình hỗ trợ', 'Có chuyên môn, tay nghề', 'Thị trường ổn định'];

// kieu: text | ngay | xa_phuong | vi_tri | chon | nhieu | tien | vay
// so: số thứ tự câu hỏi theo danh sách đã gửi; them: trường thêm để thống kê
export const KHUNG = [
  {
    muc: 'Thông tin thanh niên',
    truong: [
      { so: 1, id: 'ho_ten', nhan: 'Họ và tên', kieu: 'text', batBuoc: true },
      { so: 2, id: 'chuc_vu', nhan: 'Chức vụ trong cơ sở', kieu: 'text', goiY: 'Nếu có, ví dụ: chủ hộ, giám đốc, tổ trưởng' },
      { so: 3, id: 'ngay_sinh', nhan: 'Ngày tháng năm sinh', kieu: 'ngay', batBuoc: true },
    ],
  },
  {
    muc: 'Cơ sở và địa bàn',
    truong: [
      { so: 4, id: 'xa_phuong', nhan: 'Xã, phường', kieu: 'xa_phuong', batBuoc: true, goiY: 'Chọn 1 trong 103 xã, phường; gõ tên cũ cũng tìm được' },
      { so: 4, id: 'dia_chi', nhan: 'Địa chỉ cơ sở', kieu: 'text', goiY: 'Số nhà, ấp hoặc khu vực, tuyến đường' },
      { so: 4, id: 'vi_tri', nhan: 'Vị trí trên bản đồ', kieu: 'vi_tri', goiY: 'Bật định vị trên điện thoại hoặc chạm chọn trên bản đồ' },
    ],
  },
  {
    muc: 'Mô hình khởi nghiệp',
    truong: [
      { so: 5, id: 'ten_mo_hinh', nhan: 'Tên mô hình', kieu: 'text', batBuoc: true },
      { so: 5, id: 'loai_hinh', nhan: 'Loại hình', kieu: 'chon', luaChon: LOAI_HINH, batBuoc: true },
      { id: 'linh_vuc', nhan: 'Lĩnh vực', kieu: 'chon', luaChon: LINH_VUC, batBuoc: true, them: true },
      { id: 'giai_doan', nhan: 'Giai đoạn', kieu: 'chon', luaChon: GIAI_DOAN, batBuoc: true, them: true },
      { so: 6, id: 'san_pham', nhan: 'Sản phẩm', kieu: 'text', batBuoc: true },
    ],
  },
  {
    muc: 'Vốn',
    truong: [
      { so: 7, id: 'von_dau_tu', nhan: 'Quy mô đầu tư', kieu: 'tien' },
      { so: 8, id: 'vay_nhcsxh', nhan: 'Vay vốn Ngân hàng Chính sách xã hội', kieu: 'vay', batBuoc: true, goiY: 'Đã vay, chưa có nhu cầu hoặc dự kiến vay; nếu vay thì bao nhiêu' },
    ],
  },
  {
    muc: 'Kiến nghị, khó khăn, thuận lợi',
    truong: [
      { so: 9, id: 'kien_nghi', nhan: 'Kiến nghị, đề xuất', kieu: 'nhieu', luaChon: KIEN_NGHI },
      { so: 10, id: 'kho_khan', nhan: 'Khó khăn gặp phải', kieu: 'nhieu', luaChon: KHO_KHAN },
      { so: 11, id: 'thuan_loi', nhan: 'Thuận lợi đang có', kieu: 'nhieu', luaChon: THUAN_LOI },
    ],
  },
  {
    muc: 'Câu hỏi chi tiết',
    choBoSung: true,
    ghiChu: 'Đang chờ bộ câu hỏi chi tiết. Câu hỏi mới thêm vào khung này sẽ tự hiện trên thẻ dự án.',
    truong: [],
  },
];

export const KIEU_MO_TA = {
  text: 'Nhập chữ',
  ngay: 'Chọn ngày',
  xa_phuong: 'Chọn từ danh mục',
  vi_tri: 'Định vị GPS',
  chon: 'Chọn một',
  nhieu: 'Chọn nhiều, có ô ghi thêm',
  tien: 'Số tiền (triệu đồng)',
  vay: 'Chọn một và số tiền',
};
