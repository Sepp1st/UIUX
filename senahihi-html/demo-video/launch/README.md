# Sổ Chợ · A morning at the market

Bản ngang 1920 × 1080 dành cho máy chiếu. Bản dọc 1080 × 1920 và bản vuông 1080 × 1080 có bố cục riêng. Cả ba bản dùng cùng nhạc nền, tiêu đề tiếng Anh và hình chụp giao diện tiếng Việt từ prototype HTML. Dữ liệu trong ứng dụng là ví dụ. Mục Hôm nay minh họa các khoản đã ghi đến thời điểm xem trong buổi sáng.

Trong toàn bộ phần thao tác từ giây 10 đến giây 84, điện thoại nằm cố định ở giữa. Viền vàng đánh dấu chi tiết ngay trên màn hình. Chuyển cảnh chạy phía sau điện thoại.

| Thời gian | Nội dung |
| --- | --- |
| 00–08 giây | Hai khách trùng tên Bà Tư và chiếc giỏ đỏ |
| 08–22 giây | Giới thiệu Sổ Chợ, tìm khách và xem riêng số nợ |
| 22–38,5 giây | Ghi nợ khi mất mạng |
| 38,5–46 giây | Ghi nhận khoản khách trả |
| 46–52 giây | Xem phiếu đã lưu và số tiền còn nợ |
| 52–58 giây | Mở sổ và đối chiếu hai giao dịch |
| 58–73 giây | Chủ sạp kiểm tra đề nghị sửa số tiền |
| 73–90 giây | Tiền bán hàng, tiền thực nhận, tổng nợ và lời mời dùng thử |

[Xem riêng đoạn nhận tiền và đối chiếu](SoCho-Launch-90s-payment.mp4) từ giây 38,5 đến giây 58.

## Dựng lại

Mở terminal tại thư mục này. Dùng Node.js 22 và Python 3.12 trở lên. Cài thư viện và chạy các lệnh sau trên Linux.

```sh
npm ci
python3 -m venv work/venv
work/venv/bin/pip install numpy==2.5.5 scipy==1.18.1
node film.cjs plan
work/venv/bin/python score.py
for aspect in wide square vertical; do
  node film.cjs review "$aspect"
  node film.cjs render "$aspect"
done
cp work/wide.jpg poster.jpg
node verify.cjs
node excerpt.cjs
node playback.cjs
```

Các ảnh giao diện đã nằm trong `frames/`. Nếu cần cập nhật giao diện, chạy `node capture.cjs` trước khi dựng. Các lệnh chụp màn hình và thử phát video dùng Chrome tại `/usr/bin/google-chrome` hoặc đường dẫn trong biến môi trường `CHROME`.

Sửa chữ và chuyển cảnh trong `film.cjs`. Mảng `cues` chọn màn hình và vùng nhấn theo từng mốc thời gian. Tọa độ các nút được lấy từ HTML vào `frames/areas.json`. Lệnh `node verify.cjs` kiểm tra bốn góc màn hình trong toàn bộ 2.220 khung hình thao tác ở mỗi bản MP4. Tệp `edit-plan.json` ghi vị trí cắt ở 30 hình/giây. Nhạc do `score.py` tổng hợp ở 120 nhịp/phút. Logo xuất hiện tại hình 240 và phần kết bắt đầu tại hình 2580. Hai tranh minh họa được tạo bằng AI cho video này. Phông chữ dùng Be Vietnam Pro và Fraunces.

Mở `../index.html` để xem video hoặc vào thẳng `../../prototype.html` để thử ứng dụng. Xem các thông số đã kiểm tra trong `video-qa.json` và ảnh trích từ video trong `work/encoded-*.jpg`.

Chạy `python3 package.py` để đóng gói lại các bản MP4, mã dựng, tài nguyên và prototype thành `work/SoCho-Launch-Kit.zip`.
