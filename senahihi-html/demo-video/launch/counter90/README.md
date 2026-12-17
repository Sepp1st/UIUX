# Sổ Chợ / Buổi sáng ở sạp Thảo

Mở `index.html` để xem phim. Chọn bản ngang cho máy chiếu. Phim dài 1 phút 30 giây, có giao diện tiếng Việt, lời dẫn bằng chữ tiếng Anh và nhạc không lời. Các thao tác trong phim lấy từ bản HTML với dữ liệu mẫu. Bản dùng thử gốc vẫn giữ thông tin khách hàng ban đầu.

| Thời gian | Nội dung |
| --- | --- |
| 00:00–00:06 | Thảo bán hai sọt cà chua |
| 00:06–00:14,5 | Tìm khách và xem số tiền còn nợ |
| 00:14,5–00:26,5 | Ghi phần chưa trả và thử lại khi lưu lỗi |
| 00:26,5–00:45,5 | Nhận thêm 50.000 ₫, xem biên nhận và đối chiếu khoản nợ 250.000 ₫ |
| 00:45,5–00:52,5 | Lưu nháp tin nhắn và xem lại khi có mạng |
| 00:52,5–01:03 | Hiếu đề nghị sửa khoản ghi thừa cho chị Hai, Thảo duyệt |
| 01:03–01:09,5 | Chú Bảy kiểm tra hai khoản có thể trùng ở sạp cá |
| 01:09,5–01:20,5 | Thảo đặt chế độ riêng tư, sao lưu và khôi phục sổ |
| 01:20,5–01:28 | Đối chiếu tiền bán, tiền thu và tổng nợ của sạp |
| 01:28–01:30 | Kết phim |

Đơn hàng 180.000 ₫ được trả ngay 80.000 ₫. Khách trả nợ thêm 50.000 ₫ nên tổng tiền thu là 130.000 ₫. Tổng nợ đầu ngày của cả sạp là 350.000 ₫. Cộng thêm 100.000 ₫ từ đơn hàng, trừ khoản trả nợ và 50.000 ₫ ghi thừa cho chị Hai, tổng nợ trở về 350.000 ₫.

## Dựng lại

Các lệnh sau chạy từ thư mục chứa tệp này trên Linux với Node.js 22 và Python 3.12. Thư mục frames đã có đủ ảnh HTML. Chạy thêm `node capture.cjs` sau khi cài thư viện nếu muốn chụp lại bằng Chrome.

```sh
(cd .. && npm ci)
mkdir -p work
python3 -m venv work/venv
work/venv/bin/pip install numpy scipy
node edit.cjs
work/venv/bin/python score.py
for size in wide vertical square; do
  node spot.cjs review "$size"
  node spot.cjs render "$size"
done
node verify.cjs
node playback.cjs
```

Sửa câu chữ và mốc cắt ở `edit.cjs`, hình minh họa và chuyển động ở `spot.cjs`. Nhạc tổng hợp trong `score.py` dùng 120 nhịp/phút, mỗi nhịp ứng với 15 khung hình. Nhịp đầu ở hình 0, logo vào hình 120 và đoạn kết vào hình 2640. Danh sách từng cảnh, điểm chạm và vùng nhấn nằm trong `edit-plan.json`.
