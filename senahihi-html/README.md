# Sổ Chợ · Nhóm SenaHiHi

Bản v3.2 gồm 22 màn hình tiếng Việt, mỗi màn có kích thước 390 × 844 px.

Trong [bản tương tác](prototype.html), nhập tên hàng và số lượng ở W04 rồi lưu. Xem lại trên phiếu W05, trong sổ khách W02, khi đối chiếu W08 hoặc mở **Xem từng khoản hôm nay** ở W16. Khi ẩn tiền trong sổ khách, tên hàng và số lượng vẫn hiện.

## Phim giới thiệu Sổ Chợ

[Mở trình phát](demo-video/index.html) để xem một buổi sáng ở sạp, từ lúc tìm đúng khách đến khi xem số tiền đã thu. Phim dài 90 giây, có nhạc và chú thích tiếng Anh. Tải [bản ngang dùng khi thuyết trình](demo-video/launch/SoCho-Launch-90s-wide.mp4), [bản dọc](demo-video/launch/SoCho-Launch-90s-vertical.mp4) hoặc [bản vuông](demo-video/launch/SoCho-Launch-90s-square.mp4).

[Xem riêng phần nhận tiền và đối chiếu](demo-video/launch/SoCho-Launch-90s-payment.mp4). Phiếu đã lưu xuất hiện từ giây 46 đến giây 52 của phim.

## Video demo cũ

[Xem bản demo cũ](demo-video/SoCho-Demo-90s-English.mp4). Video dài 90 giây, 1080p, 30 fps. Màn hình ở giữa, chú thích tiếng Anh ở dưới, có nhạc nền và hiệu ứng. Phần tổng kết ngày bắt đầu ở giây 72. Video được quay từ prototype HTML với dữ liệu mẫu. Kết quả kiểm tra nằm trong [video-qa-socho.json](demo-video/video-qa-socho.json).

## Mở tệp nào?

| Tệp | Dùng để |
| --- | --- |
| `index.html` | Xem bộ thiết kế theo nhóm nghiệp vụ và các thành phần giao diện. |
| `figma-all.html` | Bảng 22 màn để xem tổng thể; không Present cả bảng trong khung điện thoại. |
| `screens/W01.html` … `screens/W22.html` | Nhập từng màn hình riêng. Mỗi tệp chứa sẵn CSS, font và SVG. |
| `prototype.html` | Bấm thử các tình huống tìm khách, ghi nợ, nhận tiền, duyệt sửa, đổi người và nhắc hẹn. |
| `NOI-NUT-FIGMA.html` | Chép mã nhỏ để nối tiếp 114 nút trên bộ 22 màn v3.2 đã dựng trong Figma. |
| `SUA-FIGMA.html` | Chép mã v3.2 chạy trong Scripter để dựng lại nội dung 22 frame Figma và nối 114 nút chuyển màn. |
| `HUONG-DAN.html` | Hướng dẫn đưa HTML vào công cụ HTML → Figma. |
| `screen-manifest.json` | Danh sách mã màn hình và liên hệ với task/scenario/flow. |
| `DESIGN-NOTES.md` | Cơ sở thiết kế và những điểm chưa được tài liệu xác nhận. |
| `QA.md` | Kết quả kiểm tra và giới hạn của bản mẫu. |

Mở trực tiếp các tệp HTML trong Chrome được. Nếu công cụ nhập Figma yêu cầu URL hoặc tiện ích trình duyệt cần một trang được phục vụ qua HTTP:

```bash
cd "/home/gyga/Project/Personal/UI UX/senahihi-html"
python3 -m http.server 4173 --bind 127.0.0.1
```

Truy cập `http://127.0.0.1:4173/figma-all.html` hoặc `http://127.0.0.1:4173/screens/W03.html`. Một số công cụ không truy cập được localhost; khi đó dùng cách dán mã HTML hoặc tải tệp lên mà công cụ đó hỗ trợ.

## Nhập Figma

1. Mở [SUA-FIGMA.html](SUA-FIGMA.html), chọn **Sao chép mã nhập Figma**.
2. Trong Figma, mở trang muốn nhập và chạy Scripter. Dán thay toàn bộ mã cũ rồi bấm **Run**.
3. Khi mã chọn W01, đóng Scripter rồi bấm **Present**. Lần đầu, mã tạo section **Sổ Chợ · 22 màn · v3.2** và giữ bản cũ. Nếu chạy lại trên cùng trang, mã nhận diện v3.2 và có thể nối tiếp khi bị gián đoạn.

Mã đã qua kiểm tra bằng mô phỏng API. Bản Figma có 114 liên kết chuyển màn và dữ liệu cố định. Mở [prototype.html](prototype.html) để nhập số, tính tiền, thử tìm kiếm hoặc lưu. Các tệp HTML trong thư mục screens dùng khi cần nhập từng màn riêng.

## Bản bấm thử

- Chọn tình huống ở bên trái trên desktop. Mỗi tình huống đặt lại bộ dữ liệu hư cấu tương ứng.
- Chủ sạp dùng PIN thử `2468`; Hiếu hoặc Hậu dùng PIN thử `1234`. Đây là mô phỏng giao diện, không phải cơ chế xác thực.
- Các khoản ghi được lưu bằng localStorage của trình duyệt. Không dùng bản mẫu làm sổ nợ thực tế.
- Công tắc mạng chỉ mô phỏng trạng thái. Không có máy chủ đồng bộ hoặc dịch vụ gửi tin nhắn. Nút gửi báo rõ khi chưa có kênh gửi.
- Có thể tạo tệp JSON của dữ liệu mẫu và chọn lại để thử luồng khôi phục trên trình duyệt.
- Chọn tình huống 06 để xem ví dụ ngày 30/11. Sạp bán 400.000 ₫, thu 180.000 ₫ và khách còn nợ tổng cộng 320.000 ₫. Trong các tình huống khác, mục Hôm nay tính theo sổ đang mở. Nếu thiếu chi tiết bán hàng, ứng dụng ghi “Chưa đủ số liệu” ở các tổng chưa tính được.

## Chỉnh và dựng lại

Chỉnh `styles.css`, `prototype.js` hoặc dữ liệu màn trong `build.py`, sau đó chạy:

```bash
python3 build.py
```

Không cần npm, bundler hoặc framework để dùng hay dựng lại. Python chỉ dùng thư viện chuẩn.

## Skill và tài nguyên

Đã cài và áp dụng [taste-skill / design-taste-frontend](https://github.com/Leonxlnx/taste-skill), bản 2.5.1: palette `teal-on-paper`, thang khoảng cách và bo góc thống nhất, công cụ lấy Lucide SVG, motion CSS nguyên bản và công cụ kiểm tra/chụp Chrome.

Các quy tắc dành cho landing page được điều chỉnh cho đầu ra là bộ màn hình ứng dụng và HTML nhập Figma. Be Vietnam Pro thay cặp Funnel vì bộ Funnel được cấp không có đầy đủ glyph tiếng Việt. Chi tiết và trạng thái gate được ghi trong `QA.md`.

Font Be Vietnam Pro theo SIL Open Font License, kèm `assets/fonts/OFL.txt`. Icon giao diện là Lucide qua bộ giải quyết icon của skill; nguồn và giấy phép trong `assets/icons/icons-credits.json`. Không dùng ảnh stock hoặc ảnh dựng thay cho giao diện.
