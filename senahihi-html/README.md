# SenaHiHi · HTML để nhập Figma

Bộ giao diện mobile tiếng Việt gồm **22 màn hình W01–W22**, kích thước **390 × 844 px**, đối chiếu 10 luồng nghiệp vụ trong tài liệu SenaHiHi.

## Video demo

Bản mới nhất: [SenaHiHi-Demo-90s-English-Centered.mp4](demo-video/SenaHiHi-Demo-90s-English-Centered.mp4). Màn hình ứng dụng ở giữa, chú thích tiếng Anh phía dưới; giữ thời lượng 90 giây, nhạc và hiệu ứng của bản dựng trước. Khung hình 1920 × 1080, 30 fps. Bố cục được kiểm tra để màn hình vẫn ở giữa và không chồng chú thích khi zoom. Mã bố cục ở `demo-video/make-centered-stage.py`, hồ sơ kiểm tra ở `demo-video/video-qa-centered.json`.

Video quay trực tiếp từ prototype HTML: [SenaHiHi-Demo-90s-English.mp4](demo-video/SenaHiHi-Demo-90s-English.mp4), **90 giây, 1920 × 1080, 30 fps**, chú thích tiếng Anh, không thuyết minh. Mở [trang xem video](demo-video/index.html) để phát hoặc tải MP4. Nội dung tập trung vào phân biệt khách trùng tên, kiểm tra số dư trước khi ghi/nhận tiền và duyệt chỉnh sửa theo vai trò.

Bản dựng có nhạc và hiệu ứng: [SenaHiHi-Demo-90s-English-Edited.mp4](demo-video/SenaHiHi-Demo-90s-English-Edited.mp4). Giữ 90 giây; thêm bốn chuyển cảnh chính, bốn lần chuyển nội dung bằng chữ động, ba lần zoom giao diện và nhạc không lời 96 BPM tự tạo, kèm tiếng bấm/chuyển cảnh. Âm lượng đo được −19,8 LUFS, true peak −2 dBFS. Bản cũ được giữ lại. Mã dựng nằm trong `demo-video/make-edited-stage.py`, `synth-music.py`, `finish-edited-video.py`; hồ sơ kiểm tra ở `demo-video/video-qa-edited.json`.

Các thao tác được thực hiện trong Chrome trên prototype đang hoạt động; các kiểm tra xác nhận số dư 200.000 → 300.000 → 250.000 ₫ và một tình huống riêng Hiếu gửi sửa 150.000 → 100.000 ₫ để chủ sạp duyệt. Dữ liệu hư cấu, PIN và đồng bộ là mô phỏng. Hồ sơ kiểm tra video nằm trong `demo-video/video-qa.json`; mã quay/dựng ở `demo-video/record-demo.cjs` và `demo-video/finish-video.py`. MP4 dùng H.264/AAC, đã giải mã toàn bộ và thử phát/tua trong Chrome.

Bản cập nhật câu chữ đã dùng [humanizer-vi](https://github.com/longhang2004/vietnamese-humanizer/tree/main/skills/humanizer-vi): bỏ chú thích lặp, rút gọn nút và nhãn, giữ số tiền, tên khách và các luồng thao tác. Ô tìm khách dùng tên truy cập cho trình đọc màn hình, không có dòng hướng dẫn phía trên.

## Mở tệp nào?

| Tệp | Dùng để |
| --- | --- |
| `index.html` | Xem bộ thiết kế theo nhóm nghiệp vụ và các thành phần giao diện. |
| `figma-all.html` | Bảng 22 màn để xem tổng thể; không Present cả bảng trong khung điện thoại. |
| `screens/W01.html` … `screens/W22.html` | Nhập từng màn hình riêng. Mỗi tệp chứa sẵn CSS, font và SVG. |
| `prototype.html` | Bấm thử các tình huống tìm khách, ghi nợ, nhận tiền, duyệt sửa, đổi người và nhắc hẹn. |
| `NOI-NUT-FIGMA.html` | Chép mã nhỏ để nối tiếp 114 nút trên bộ 22 màn đã giữ lại trong Figma. |
| `SUA-FIGMA.html` | Chép mã bản sửa 2 chạy trong Scripter để dựng lại nội dung 22 frame Figma và nối 114 nút chuyển màn. |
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

1. Dùng tệp riêng trong `screens/` để mỗi lần nhập chỉ có một màn. `figma-all.html` nhập cả bảng; frame bao ngoài không dùng làm màn bắt đầu Prototype.
2. Các phần tử `.phone` có kích thước 390 × 844 px. Sau khi nhập, cần đưa từng màn ra thành frame riêng để Present. HTML không bảo đảm công cụ nhập sẽ tự chọn đúng cấp frame.
3. Font là **Be Vietnam Pro**, có đủ tiếng Việt. Nếu Figma báo thiếu font, các tệp cài đặt nằm trong `assets/fonts/ttf/`.
4. Kiểm tra lại ngắt dòng, icon, vùng cuộn và Auto Layout sau khi nhập. Việc chuyển CSS sang layer tùy công cụ; bộ này đã được nhập qua html.to.design MCP; chưa kiểm tra thủ công từng layer và Auto Layout.
5. JavaScript trong prototype trình duyệt không tự trở thành tương tác Figma. Với bản đã nhập, mở `SUA-FIGMA.html` và chạy mã trong Scripter. Bản sửa 2 dựng chữ, nền và icon trực tiếp từ bố cục HTML ở section `SenaHiHi · Prototype đã sửa`; tự chọn W01 và nối điều hướng. Các section cũ được giữ lại. Chưa chạy mã trong file Figma thực tế; xem `figma-prototype/README.md` về phạm vi và kiểm tra cục bộ.

## Bản bấm thử

- Chọn tình huống ở bên trái trên desktop. Mỗi tình huống đặt lại bộ dữ liệu hư cấu tương ứng.
- Chủ sạp dùng PIN thử `2468`; Hiếu hoặc Hậu dùng PIN thử `1234`. Đây là mô phỏng giao diện, không phải cơ chế xác thực.
- Các khoản ghi được lưu bằng localStorage của trình duyệt. Không dùng bản mẫu làm sổ nợ thực tế.
- Công tắc mạng chỉ mô phỏng trạng thái. Không có máy chủ đồng bộ hoặc dịch vụ gửi tin nhắn. Nút gửi báo rõ khi chưa có kênh gửi.
- Có thể tạo tệp JSON của dữ liệu mẫu và chọn lại để thử luồng khôi phục trên trình duyệt.
- Báo cáo ngày 30/11 dùng bộ ví dụ riêng: tiền hàng 400.000 ₫; tiền nhận 180.000 ₫; nợ cuối ngày 320.000 ₫. Không cộng lẫn với tài khoản Bà Tư của luồng khác.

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

## Lần nhập Figma đã hoàn tất

Đã nhập 22 màn hình bằng html.to.design MCP. Bản đầu được ghi ở `html-to-design-result-sdk.json`. Sau khi người dùng báo đã xóa, đã nhập lại một lần qua MCP: section **SenaHiHi · 22 màn hình · Khôi phục**, node `7:1840`. Biên nhận khôi phục trong `html-to-design-restore-result.json`; trạng thái hiện tại trong `html-to-design-import.json`. Mã Scripter đã cập nhật để tìm bản khôi phục này; chưa chạy nối nút trong Figma.
