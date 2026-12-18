# Sinh dữ liệu VÍ DỤ MINH HỌA cho trang (không phải số liệu thật). Chạy lại sẽ ra đúng bộ cũ (seed cố định).
import json, random
random.seed(20261218)

# Tâm gần đúng các xã/phường dùng cho ví dụ (chỉ để đặt điểm minh họa)
TAM = {
 'Phường Ninh Kiều':(10.0300,105.7780),'Phường Cái Khế':(10.0440,105.7790),'Phường Tân An':(10.0180,105.7570),
 'Phường An Bình':(10.0000,105.7300),'Phường Bình Thủy':(10.0650,105.7400),'Phường Thới An Đông':(10.0900,105.7150),
 'Phường Cái Răng':(9.9930,105.7450),'Phường Hưng Phú':(10.0120,105.7970),'Phường Ô Môn':(10.1100,105.6180),
 'Phường Thốt Nốt':(10.2660,105.5270),'Phường Vị Thanh':(9.7840,105.4690),'Phường Ngã Bảy':(9.8160,105.8190),
 'Phường Long Mỹ':(9.6810,105.5690),'Phường Sóc Trăng':(9.6030,105.9740),'Phường Phú Lợi':(9.5960,105.9800),
 'Phường Mỹ Xuyên':(9.5570,105.9860),'Phường Vĩnh Châu':(9.3300,105.9800),'Phường Ngã Năm':(9.5650,105.5990),
 'Xã Phong Điền':(9.9990,105.6700),'Xã Thới Lai':(10.0650,105.5600),'Xã Cờ Đỏ':(10.0930,105.4320),
 'Xã Vĩnh Thạnh':(10.2250,105.3950),'Xã Châu Thành':(9.9300,105.8050),'Xã Vị Thủy':(9.8050,105.5430),
 'Xã Kế Sách':(9.7660,105.9800),'Xã Long Phú':(9.6100,106.1150),'Xã Trần Đề':(9.5150,106.1850),
 'Xã Mỹ Tú':(9.6370,105.8300),'Xã Phú Lộc':(9.4300,105.7420),
}

# (tên mô hình, lĩnh vực, sản phẩm, xã/phường, loại hình, giai đoạn)
DU_AN = [
 ('Nấm bào ngư sạch Phong Điền','Nông nghiệp công nghệ cao','Nấm bào ngư tươi, nấm sấy giòn','Xã Phong Điền','Hộ kinh doanh','Đang hoạt động'),
 ('Dưa lưới nhà màng Thới Lai','Nông nghiệp công nghệ cao','Dưa lưới ruột cam trồng trong nhà màng','Xã Thới Lai','Hợp tác xã','Mở rộng'),
 ('Rau thủy canh An Bình','Nông nghiệp công nghệ cao','Rau ăn lá thủy canh hồi lưu','Phường An Bình','Hộ kinh doanh','Đang hoạt động'),
 ('Vườn sầu riêng sạch Long Mỹ','Nông nghiệp công nghệ cao','Sầu riêng trồng theo VietGAP','Phường Long Mỹ','Tổ hợp tác','Thử nghiệm'),
 ('Trùn quế Vĩnh Thạnh','Nông nghiệp công nghệ cao','Phân trùn quế, trùn giống','Xã Vĩnh Thạnh','Hộ kinh doanh','Đang hoạt động'),
 ('Lúa thơm hữu cơ Mỹ Tú','Nông nghiệp công nghệ cao','Gạo thơm canh tác hữu cơ','Xã Mỹ Tú','Hợp tác xã','Thử nghiệm'),
 ('Bánh pía nhà làm Mỹ Xuyên','Chế biến nông sản, thực phẩm','Bánh pía sầu riêng, bánh in','Phường Mỹ Xuyên','Hộ kinh doanh','Mở rộng'),
 ('Khô cá lóc một nắng Ngã Năm','Chế biến nông sản, thực phẩm','Khô cá lóc, khô cá sặc','Phường Ngã Năm','Hộ kinh doanh','Đang hoạt động'),
 ('Trà khóm sấy Vị Thanh','Chế biến nông sản, thực phẩm','Trà khóm sấy, mứt khóm','Phường Vị Thanh','Hộ kinh doanh','Thử nghiệm'),
 ('Bánh tráng gạo lứt Thốt Nốt','Chế biến nông sản, thực phẩm','Bánh tráng gạo lứt ăn kiêng','Phường Thốt Nốt','Hộ kinh doanh','Đang hoạt động'),
 ('Mắm cá linh Kế Sách','Chế biến nông sản, thực phẩm','Mắm cá linh, nước mắm cá linh','Xã Kế Sách','Tổ hợp tác','Ý tưởng'),
 ('Bột rau má sấy lạnh Cái Răng','Chế biến nông sản, thực phẩm','Bột rau má, bột lá dứa','Phường Cái Răng','Doanh nghiệp','Đang hoạt động'),
 ('Lươn không bùn Cờ Đỏ','Thủy sản','Lươn thương phẩm nuôi bể bạt','Xã Cờ Đỏ','Hộ kinh doanh','Đang hoạt động'),
 ('Cá thát lát rút xương Châu Thành','Thủy sản','Chả cá thát lát, cá thát lát rút xương','Xã Châu Thành','Hợp tác xã','Mở rộng'),
 ('Tôm thẻ tuần hoàn Vĩnh Châu','Thủy sản','Tôm thẻ chân trắng nuôi tuần hoàn','Phường Vĩnh Châu','Doanh nghiệp','Đang hoạt động'),
 ('Ếch giống Vĩnh Thạnh','Thủy sản','Ếch giống, ếch thịt','Xã Vĩnh Thạnh','Hộ kinh doanh','Thử nghiệm'),
 ('Cua giống Trần Đề','Thủy sản','Cua biển giống ương bể','Xã Trần Đề','Tổ hợp tác','Ý tưởng'),
 ('Homestay miệt vườn Phong Điền','Du lịch, dịch vụ','Lưu trú nhà vườn, trải nghiệm làm bánh','Xã Phong Điền','Hộ kinh doanh','Đang hoạt động'),
 ('Xuồng tour chợ nổi Cái Răng','Du lịch, dịch vụ','Tour chợ nổi sáng sớm bằng xuồng','Phường Cái Răng','Hộ kinh doanh','Mở rộng'),
 ('Cà phê sách Bến Ninh','Du lịch, dịch vụ','Cà phê, không gian đọc cho sinh viên','Phường Ninh Kiều','Hộ kinh doanh','Đang hoạt động'),
 ('Tour sông nước Ngã Bảy','Du lịch, dịch vụ','Tour chợ nổi Ngã Bảy, ẩm thực địa phương','Phường Ngã Bảy','Tổ hợp tác','Thử nghiệm'),
 ('Sửa xe lưu động Ô Môn','Du lịch, dịch vụ','Sửa xe máy tận nơi đặt qua Zalo','Phường Ô Môn','Hộ kinh doanh','Ý tưởng'),
 ('Đặc sản Tây Đô giao nhanh','Thương mại, bán hàng online','Bán đặc sản qua sàn thương mại điện tử','Phường Cái Khế','Doanh nghiệp','Đang hoạt động'),
 ('Livestream nông sản Tân An','Thương mại, bán hàng online','Bán trái cây qua livestream','Phường Tân An','Hộ kinh doanh','Thử nghiệm'),
 ('Gạo thơm Sóc Trăng online','Thương mại, bán hàng online','Gạo thơm đóng túi bán online','Phường Phú Lợi','Hộ kinh doanh','Mở rộng'),
 ('Góc hàng Việt Hưng Phú','Thương mại, bán hàng online','Cửa hàng hàng Việt và đặt hàng online','Phường Hưng Phú','Hộ kinh doanh','Ý tưởng'),
 ('Cảm biến tưới vườn Bình Thủy','Công nghệ, chuyển đổi số','Bộ cảm biến độ ẩm, tưới tự động','Phường Bình Thủy','Doanh nghiệp','Thử nghiệm'),
 ('Phần mềm sổ sách hợp tác xã','Công nghệ, chuyển đổi số','Phần mềm ghi chép thu chi cho HTX','Phường Ninh Kiều','Doanh nghiệp','Đang hoạt động'),
 ('Thiết kế web cho hộ kinh doanh','Công nghệ, chuyển đổi số','Trang bán hàng, mã QR cho cửa hàng nhỏ','Phường Thới An Đông','Hộ kinh doanh','Ý tưởng'),
 ('Drone phun thuốc Thới Lai','Công nghệ, chuyển đổi số','Dịch vụ phun thuốc bằng thiết bị bay','Xã Thới Lai','Tổ hợp tác','Thử nghiệm'),
 ('Đan lục bình Vị Thủy','Thủ công mỹ nghệ','Giỏ, thảm đan lục bình','Xã Vị Thủy','Tổ hợp tác','Đang hoạt động'),
 ('Túi cói thủ công Ô Môn','Thủ công mỹ nghệ','Túi xách, hộp quà đan cói','Phường Ô Môn','Hộ kinh doanh','Thử nghiệm'),
 ('Gáo dừa mỹ nghệ Long Phú','Thủ công mỹ nghệ','Chén, muỗng, đèn từ gáo dừa','Xã Long Phú','Hộ kinh doanh','Ý tưởng'),
 ('Nến thơm tinh dầu Sóc Trăng','Thủ công mỹ nghệ','Nến thơm, quà lưu niệm','Phường Sóc Trăng','Hộ kinh doanh','Đang hoạt động'),
 ('Mứt dừa non Phú Lộc','Chế biến nông sản, thực phẩm','Mứt dừa non nhiều vị','Xã Phú Lộc','Hộ kinh doanh','Thử nghiệm'),
 ('Vịt chạy đồng Ngã Năm','Nông nghiệp công nghệ cao','Vịt thả đồng truy xuất nguồn gốc','Phường Ngã Năm','Tổ hợp tác','Ý tưởng'),
]

HO = ['Nguyễn','Trần','Lê','Phạm','Huỳnh','Võ','Đặng','Bùi','Dương','Lâm','Thạch','Danh']
DEM_NAM = ['Văn','Minh','Quốc','Hoàng','Thành','Hữu','Tấn']
DEM_NU = ['Thị','Ngọc','Thanh','Kim','Bảo','Thu']
TEN_NAM = ['Khang','Phúc','Tài','Nghĩa','Duy','Toàn','Hiếu','Trí','Lộc','Vinh','Khoa','Sang']
TEN_NU = ['Hằng','Thảo','Nhi','Trâm','Ngân','Vy','My','Hân','Yến','Linh','Tiên','Diễm']
KHO_KHAN = ['Thiếu vốn','Khó tìm đầu ra','Thiếu kỹ năng quản lý','Thiếu lao động','Thủ tục pháp lý','Thời tiết, dịch bệnh','Giá nguyên liệu biến động']
THUAN_LOI = ['Được Đoàn, Hội hỗ trợ','Chính sách của địa phương','Nguyên liệu tại chỗ','Gia đình hỗ trợ','Có chuyên môn, tay nghề','Thị trường ổn định']
KIEN_NGHI = ['Hỗ trợ vốn vay ưu đãi','Đào tạo, tập huấn','Kết nối tiêu thụ','Hỗ trợ thủ tục, pháp lý','Quảng bá, chuyển đổi số','Hỗ trợ mặt bằng']
VON = {'Ý tưởng':(10,60),'Thử nghiệm':(40,200),'Đang hoạt động':(120,900),'Mở rộng':(600,2500)}
CHUC_VU = {'Hộ kinh doanh':'Chủ hộ kinh doanh','Doanh nghiệp':'Giám đốc','Hợp tác xã':'Giám đốc hợp tác xã','Tổ hợp tác':'Tổ trưởng tổ hợp tác'}

out = []
for i,(ten,lv,sp,xp,lh,gd) in enumerate(DU_AN, start=1):
    nu = random.random() < 0.45
    ho_ten = f"{random.choice(HO)} {random.choice(DEM_NU if nu else DEM_NAM)} {random.choice(TEN_NU if nu else TEN_NAM)}"
    lat0, lng0 = TAM[xp]
    lat = round(lat0 + random.uniform(-0.004, 0.004), 5)
    lng = round(lng0 + random.uniform(-0.005, 0.002), 5)
    lo, hi = VON[gd]
    von = int(round(random.uniform(lo, hi) / 5) * 5)
    r = random.random()
    vay = 'da_vay' if r < 0.36 else ('du_kien' if r < 0.64 else 'chua_co_nhu_cau')
    tien = None if vay == 'chua_co_nhu_cau' else int(min(100, max(20, round(von * random.uniform(0.2, 0.6) / 10) * 10)))
    nam = random.randint(1996, 2006)
    ngay = f"{nam}-{random.randint(1,12):02d}-{random.randint(1,28):02d}"
    out.append({
        'id': f'vd-{i:02d}', 'minh_hoa': True,
        'ho_ten': ho_ten, 'chuc_vu': CHUC_VU.get(lh, 'Chủ cơ sở'), 'ngay_sinh': ngay,
        'xa_phuong': xp, 'dia_chi': f'Ấp/khu vực minh họa, {xp}', 'vi_do': lat, 'kinh_do': lng,
        'ten_mo_hinh': ten, 'loai_hinh': lh, 'linh_vuc': lv, 'giai_doan': gd, 'san_pham': sp,
        'von_dau_tu': von, 'vay_nhcsxh': vay, 'so_tien_vay': tien,
        'kien_nghi': random.sample(KIEN_NGHI, random.randint(1,3)),
        'kho_khan': random.sample(KHO_KHAN, random.randint(1,3)),
        'thuan_loi': random.sample(THUAN_LOI, random.randint(1,2)),
        'tao_luc': f"2026-{random.choice([11,12])}-{random.randint(1,17):02d}T{random.randint(7,20):02d}:{random.randint(0,59):02d}:00+07:00",
    })
json.dump(out, open('data/du-lieu-minh-hoa.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
wards = {o['xa_phuong'] for o in out}
names = {o['ten'] for o in json.load(open('data/xa-phuong.json',encoding='utf-8'))}
assert wards <= names, wards - names
print(len(out), 'dự án ví dụ ở', len(wards), 'xã/phường; tổng vốn', sum(o['von_dau_tu'] for o in out), 'triệu')
