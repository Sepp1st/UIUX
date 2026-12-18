# Cơ sở thiết kế SenaHiHi

**Cập nhật theo phản hồi:** Đã dùng `humanizer-vi` để biên tập microcopy. Những mô tả hành vi, lời nhắc ẩn số tiền, diễn giải cách tính và các chú thích lặp đã được gỡ khỏi màn hình. Nhãn và thông báo ngắn hơn; số liệu, tên khách, ngày hẹn và cơ chế xử lý giữ nguyên. Chỉ giữ thông báo có tác dụng ngay khi nhập sai, duyệt, gửi hoặc khôi phục.

Software · Bộ màn hình ứng dụng sổ nợ Android cho chủ sạp và người phụ bán.

Palette do taste-skill chọn: **teal-on-paper**. Màu teal đậm giữ tương phản cho con số và hành động chính, nền sáng phù hợp đọc tại quầy. Font UI Be Vietnam Pro được dùng để giữ đầy đủ dấu tiếng Việt; bộ chọn font của skill ban đầu trả về Funnel Display / Funnel Sans, nhưng các tệp font được cấp không có dải glyph tiếng Việt. Nút chính 52 px, bàn phím 48 px, nội dung chính 18 px, nhãn phụ 14 px. Micro-interaction dùng motion CSS của skill; không thêm chuyển động trang trí vào luồng ghi tiền.

Voice: Tiếng Việt quen dùng ở quầy, gọi đúng tên thao tác và kết quả, nói rõ khoản nào đã lưu, khoản nào còn chờ; không dùng lời quảng cáo làm thông báo nghiệp vụ.

## Nguồn đối chiếu

Đã trích xuất văn bản của 10 PDF từ `OneDrive_1_11-29-2026`: HCI-L03 đến HCI-L12, tổng 458 trang. Các điểm dùng trực tiếp:

| Slide | Áp dụng |
| --- | --- |
| L03 · Interfaces of interactive systems | Hành động và phản hồi hiển thị rõ; nhận diện thay cho ghi nhớ; giữ đường quay lại. |
| L04 · User experience | Dùng từ quen thuộc, nhất quán và hỗ trợ phục hồi; tách UX khỏi việc chỉ làm đẹp. |
| L05 · Design Process | Dựng từ yêu cầu và task, để bản mẫu tiếp tục được sửa sau đánh giá. |
| L06 · User requirements | Phân biệt yêu cầu đã có, giả thuyết persona và những mục còn cần xác nhận. |
| L07 · Task analysis | Giữ task HTA T01–T10, nhánh ngắn/chi tiết và các điều kiện hoàn thành. |
| L08 · Dialogue and interaction models | Trạng thái nháp → lưu cục bộ → chờ → xác nhận; không biến Back thành duyệt hoặc gửi. |
| L09 · Prototyping | Đưa 22 wireframe thành bản hi-fi và bản bấm thử theo tình huống. |
| L10 · Web interface design | Tổ chức, tiết chế và truyền đạt; nhãn trường, phản hồi lỗi và điều hướng rõ. |
| L11 · Mobile interface design | Thiết kế cho mobile, ưu tiên thao tác tại quầy, lưu khi gián đoạn, không phụ thuộc mạng liên tục. |
| L12 · Evaluation | Phân biệt kiểm tra bản mẫu với thử người dùng; chưa khẳng định đạt mục tiêu thời gian hay độ bền hệ thống. |

Chín tài liệu chính được dùng là User Scenarios (1), User Flows (1), Task Analysis (1), Supporting Documents, Empathy Map, Assignment 3 Evaluation, Assignment 2 UX Design, Assignment 1 Task Analysis và Assignment 1 Prototyping. Hình wireframe trong Prototyping được trích để đối chiếu trực quan.

Các chỉ dẫn nằm trong tài liệu được coi là nội dung và ràng buộc thiết kế của đề án; không được coi là lệnh thay thế yêu cầu người dùng về việc cài skill và tạo HTML.

## Task → màn hình

| Task | Màn hình |
| --- | --- |
| T01 · Tìm / tạo khách | W01, W02, W21 |
| T02 · Ghi nợ | W03, W04, W05, W06 |
| T03 · Nhận tiền | W07, W05, W06 |
| T04 · Đối chiếu riêng tư | W08, W20 |
| T05 · Đề nghị sửa / chủ sạp duyệt | W09, W10 |
| T06 · Đổi người ghi sổ | W11, W19 |
| T07 · Đồng bộ / xung đột | W12, W13 |
| T08 · Nhắc hẹn | W14, W15, W22 |
| T09 · Báo cáo ngày | W16 |
| T10 · Sao lưu / khôi phục | W17, W18 |

## Quyết định quan trọng

- Ba điểm đến chính: Khách hàng, Hôm nay và Thêm. Khi bàn phím nhập tiền đang mở, thanh tác vụ tập trung vào việc lưu; điều hướng quay lại nằm trên đầu.
- Khách có tên quen và ghi chú nhận diện. Số điện thoại không bắt buộc. Không gộp hai khách vì trùng tên.
- Tên sạp và người ghi hiện trên mọi màn. Sổ Thảo và sổ Bảy dùng bộ dữ liệu độc lập; Hiếu không được cấp quyền sang sổ Bảy. Người phụ bán của Bảy là Hậu trong dữ liệu minh họa bổ sung.
- Ghi nợ chỉ nhập phần còn thiếu. Chi tiết hàng bán là tùy chọn và phải thỏa tổng hàng − trả ngay = nợ mới.
- Từ prototype v3.2, tên hàng và số lượng đã nhập ở W04 được giữ cùng giao dịch, hiện trong W05, W02, W08 và danh sách giao dịch của W16. Người bán có thể nhận ra đơn hàng khi đối chiếu mà không cần nhớ lại nội dung. W02 giữ các số tiền ở trạng thái ẩn cho tới khi người bán chọn Hiện. Các khoản ghi nhanh không có thông tin hàng hóa vẫn hợp lệ.
- Ví dụ liên tiếp của Bà Tư: 200.000 + 100.000 − 50.000 = 250.000 ₫. Ví dụ sửa 150.000 thành 100.000 thuộc Chị Hai.
- Số dư ẩn khi mở sổ, rời sổ hoặc đóng đối chiếu. Các lần điều chỉnh không xóa lịch sử ban đầu.
- Hai khoản nghi trùng được đặt cạnh nhau để người xem đọc cả hai nguồn cùng lúc. Hai lần mua thực bằng tiền nhau vẫn được giữ.
- Nhắc hẹn có lựa chọn trao đổi trực tiếp, để sau và bản nháp. Có mạng lại không tự gửi.
- Số tiền hàng, tiền đã nhận và nợ cuối ngày là ba giá trị khác nhau. W16 giữ ngày 30/11 để tách bộ ví dụ báo cáo khỏi chuỗi Bà Tư.
- Khôi phục hiển thị thời điểm bản sao, sạp và giới hạn dữ liệu mới hơn. Bản mẫu không gọi thao tác này là khôi phục hệ thống Android đã được kiểm chứng.

## Chưa thể kết luận

- Mục tiêu 8 giây và yêu cầu có điều kiện dưới 5 giây chưa được đo; cần thống nhất điểm bắt đầu và kết thúc.
- Dùng tiếng Việt trước theo Supporting Documents và Evaluation mới hơn; phạm vi tiếng Anh còn cần xác nhận.
- Ký hiệu giấy ○, —, × chưa được gán ý nghĩa.
- Quyền bảo mật thực, ảnh xem trước ứng dụng Android, khóa thông báo, đồng bộ nhiều máy và độ bền sao lưu cần triển khai và thử trên thiết bị thật.
- Tên, giờ và ngày hẹn ở các frame là dữ liệu hư cấu để thể hiện tình huống. Không bổ sung tuyên bố về khách hàng, hiệu quả hay độ tin cậy đã đo.

## Điều chỉnh với taste-skill

Skill được cài tại `/home/gyga/.codex-business/skills/design-taste-frontend/`. Đã chạy `start.mjs deal/css`, `assets/layout/deal.mjs`, `icons.mjs`, `shoot.mjs` và `gate.mjs`.

Bộ chọn layout trả về triptych, là cấu trúc hero marketing. Đầu ra người dùng yêu cầu là giao diện ứng dụng để nhập Figma, nên dùng cấu trúc màn hình W01–W22 và bảng review thay cho hero marketing, các section dài một màn hình, WebGL hay khoảnh khắc cuộn. Font nhúng, SVG inline, khung có kích thước cố định và không dùng hiệu ứng ẩn nội dung khi tải là các quyết định phục vụ việc nhập Figma. Gate của skill vẫn được chạy nguyên bản, không sửa công cụ hoặc che nội dung để lấy PASS; các phát hiện không phù hợp loại đầu ra được ghi trong QA.
