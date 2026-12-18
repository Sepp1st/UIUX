## Scripter v3.1

Mã đầy đủ và mã nối lại đã biên dịch với TypeScript 3.7.5 từ mã nguồn Scripter (rsms/scripter, 2e0444a), chạy với QuickJS và API Figma mô phỏng. Cả hai chọn W01 và có 22 màn, 114 liên kết. Chưa tái hiện được lỗi “expecting ';'” với tệp gốc trong môi trường này. Bản 3.1 đổi cách đọc lỗi và nén dữ liệu để giảm kích thước mã cần dán. Section v3 đã dựng vẫn được nhận diện.

# Kiểm tra Sổ Chợ v3 · 12/12/2026

- Chrome hiển thị đủ 22 khung 390 × 844. Không khung nào phải cuộn để xem hết dữ liệu mẫu tĩnh.
- `check-ledger.cjs` kiểm tra bán chịu, trả ngay một phần, thu nợ, tính tổng sau khi tải lại, trường hợp thiếu chi tiết, khách cùng tên, ghi trùng, nhắc nợ và khôi phục bản sao.
- `figma-prototype/test-native.cjs` chạy mã Scripter với API mô phỏng, kiểm tra nội dung phiếu “Đã lưu”, ba tổng ở W16, 114 liên kết và chạy lại. Chưa kiểm thử trong Figma thực tế.
- Video được quay lại từ HTML. 39 mốc kiểm tra vị trí màn hình, nội dung và thao tác. Đã giải mã toàn bộ 2.700 khung hình và thử phát, tua, kiểm tra âm thanh trong Chrome.
- Đây là kiểm tra kỹ thuật. Chưa có kết quả kiểm thử mức độ dễ hiểu với tiểu thương.

## Kết quả các phiên bản trước

# Kiểm tra bản cập nhật câu chữ

Đã biên tập bằng `humanizer-vi` theo yêu cầu bỏ các dòng giải thích thừa. Thay đổi nằm ở nội dung màn hình, nhãn nút, thông báo và các khối chú thích; không đổi số liệu hay luồng nghiệp vụ.

- **29/29 kiểm tra tương tác DOM đạt**, gồm ghi nợ, trả một phần hoặc toàn bộ, chặn trả vượt nợ, giữ bản nháp khi lưu lỗi, phân quyền duyệt, đồng bộ mô phỏng và nhắc hẹn. Chi tiết trong `qa-interactions.json` và `qa-interactions.log`.
- **26 tệp HTML đạt kiểm tra cấu trúc**, gồm 22 màn riêng và bốn trang phục vụ xem, nhập và hướng dẫn. Đã kiểm tra ID, nhãn trường, liên kết nội bộ và xác nhận các câu người dùng yêu cầu bỏ không xuất hiện lại trong HTML.
- Ô tìm khách giữ tên truy cập “Tìm khách” cho trình đọc màn hình. Dòng hướng dẫn nhìn thấy phía trên đã được bỏ theo yêu cầu.
- Các khối chú thích bị xóa cùng icon đi kèm. Không dùng CSS để giấu nội dung cũ.
- Ảnh chụp bản mới bằng Chrome qua shoot.mjs của taste-skill được liệt kê trong qa-visual.json: toàn bộ 22 màn, báo cáo ngày, prototype mobile/desktop và bảng review.

Các báo cáo taste-skill từ bản thiết kế trước được giữ làm lịch sử: GATE: OPEN 29 (rounds used up) trong qa-taste-gate.log, và kết quả hiệu năng 0 FAIL, 0 WARN -> PASS trong qa-performance.log. Không chạy lại gate landing page cho lần sửa microcopy này.

Đã nhập thành công vào Figma qua html.to.design MCP, section `1:2306`. Chưa kiểm tra thủ công từng layer sau khi nhập. Việc chuyển thành layer, Auto Layout và vùng cuộn còn tùy công cụ HTML → Figma. Các kiểm tra trình duyệt không thay thế thử người dùng, Android thật, xác thực, đồng bộ nhiều máy hay dịch vụ gửi tin.

## Sửa cách mở Prototype trong Figma

Ảnh người dùng gửi cho thấy cả bảng 22 màn bị Present trong một thiết bị. Bản nhập thành công chỉ xác nhận tạo layer, chưa xác nhận từng màn là một frame trình chiếu riêng hay đã có liên kết Prototype.

Đã chuẩn bị `SUA-FIGMA.html` và mã Scripter trong `figma-prototype/` để tạo 22 frame riêng, đặt W01 làm màn bắt đầu và gắn 119 hotspot điều hướng. Bản nhập gốc không bị thay thế. **Chưa chạy đoạn sửa trong file Figma thực tế** vì MCP hiện có chỉ hỗ trợ nhập HTML/URL, không chạy Plugin API.

- Chrome đo 22 màn đúng 390 × 844; toàn bộ hotspot điều hướng nằm trong phạm vi màn.
- Năm nhóm kiểm tra mô phỏng API đạt: tọa độ/đích, frame và liên kết, giữ nguyên bản gốc/flow cũ, chạy lại không tạo thêm, từ chối thiếu/sai màn và khôi phục khi nối lỗi. Chạy bằng `node figma-prototype/test.cjs`.
- Các trường nhập và 48 nút không có điều hướng vẫn cần logic trình duyệt; có danh sách trong `controls-without-navigation.json`. Mã này không chuyển JavaScript thành logic Figma.

Đã khôi phục bộ 22 màn theo yêu cầu sau khi người dùng báo xóa frame. Một lệnh MCP nhập lại thành công, trả về section `7:1840` (SenaHiHi · 22 màn hình · Khôi phục). Đã cập nhật mã Scripter tìm node này và chạy lại kiểm tra mô phỏng đạt; việc nối nút trong Figma chưa được thực thi.

## Bản sửa frame trống · native v2

Ảnh người dùng xác nhận đúng Article W01 bị trống. Payload trong Chrome có 114 phần tử nhìn thấy và đủ nội dung W01; nguyên nhân cụ thể trong layer Figma chưa xác định. Đã thay mã Scripter hiện hành bằng dựng node native từ bố cục HTML: 22 màn, 505 đoạn chữ, 264 SVG và 119 hotspot. Bốn nhóm kiểm tra test-native.cjs đạt, gồm paint/tọa độ, vùng nhìn thấy có clipping, tạo/nối/bảo toàn nguồn, chạy lại và rollback. Đã xem ảnh Chrome dựng từ dữ liệu native W01/W03/W19, kiểm tra clipboard đầy đủ mã và trang hướng dẫn vừa mobile. Đây chưa phải ảnh export Figma; chưa xác nhận mã native mới chạy trong file thực tế.

## Lỗi set_name · bản 2.1

Đã tái hiện lỗi người dùng: 264 tên SVG là object rỗng do SVGAnimatedString. Kiểm tra trước đây chưa ràng buộc kiểu của setter name. Đã sửa capture, thêm chặn dữ liệu sai lúc build, guard tên ở runtime và setter nghiêm ngặt trong mô phỏng. Năm nhóm kiểm tra native đạt, gồm dữ liệu cũ có name object. Clipboard trên trang v3 khớp hoàn toàn script đã sửa. Đây là kiểm tra cục bộ; chưa xác nhận lần chạy mới trong file Figma.

## Báo treo · bản 2.2

Chưa xác định bước treo trong phiên Figma. Đã thêm tiến độ, hiện W01 trước, nhường lượt mỗi 24 node, timeout 15 giây cho các Promise font/liên kết; giảm parse SVG từ 264 xuống 76 và đóng gói dữ liệu qua JSON.parse. Bảy nhóm kiểm tra native đạt, gồm Promise không trả về và thực thi nguyên mã Scripter phát hành trong mô phỏng API. Compiler Scripter được đối chiếu có emit output; đây không thay thế chạy trong plugin thực tế. Bản mới chưa được người dùng xác nhận hoàn thành.

## API nối nút đầu tiên · bản 2.3

Đã thêm ghi lỗi không phụ thuộc error.message, lựa chọn cách ghi reactions đồng bộ/bất đồng bộ và schema actions/action; bắt buộc đọc lại liên kết trước khi tăng bộ đếm. Giữ 22 màn khi nối lỗi, lưu trạng thái để nối tiếp và dùng lại hotspot. Chín nhóm kiểm tra native đạt, gồm lỗi string/undefined, cả bốn kiểu API/schema, tiếp tục đúng section sau lỗi, bảo toàn nguồn và nguyên mã đóng gói. Trang v5 sao chép chính xác mã mới. Chưa xác nhận thành công trên Figma thật.

## NAVIGATE về cùng frame · bản 2.4

Đã tái hiện đúng lỗi thực tế W01 Khách hàng: đích chính là W01. Fixture trước đây chưa kiểm tra ràng buộc source frame khác destination frame; nay đã kiểm tra loại frame, khác ID và cùng trang. Loại 5 liên kết tự về màn, còn 114, giữ nguyên khóa cũ và dọn hotspot lỗi khi chạy tiếp. Có mã nối tiếp 32 KB trên NOI-NUT-FIGMA.html. 11 nhóm kiểm tra đạt, gồm config cũ 119 cạnh và mã phát hành thực thi bằng mock; clipboard đúng nguyên mã, trang vừa mobile. Chưa xác nhận người dùng chạy thành công bản sửa này trong Figma.

## Prototype v3.2 – Hiển thị lại chi tiết hàng bán

- Phạm vi W04 nhập tên hàng và số lượng tùy chọn; W05 xác nhận, W02 xem sổ, W08 đối chiếu riêng và W16 xem các khoản trong ngày. Tiền hàng trừ tiền trả ngay vẫn bằng nợ mới. Các khoản trả nợ và khoản ghi nhanh không lấy nhầm chi tiết của giao dịch khác.
- Kiểm tra bằng Chrome với `check-ledger.cjs` đạt trên 22 khung 390 × 844. Đã kiểm tra lưu chi tiết, xem lại sau khi tải trang, tổng tiền với chi tiết đủ hoặc thiếu và các trường hợp ghi nhanh. Trên W02, số tiền vẫn được ẩn theo thiết lập riêng tư.
- Kiểm tra `figma-prototype/test-native.cjs` và `figma-prototype/test.cjs` đạt với 22 khung, 114 liên kết và các mẫu chi tiết hàng. Dữ liệu Figma được dựng mới thành section v3.2. Chưa xác nhận lần nhập v3.2 trong file Figma trực tuyến.
- Đây là kiểm tra hồi quy của prototype. Các mục tiêu thời gian, sự hài lòng, đánh giá chuyên gia độc lập và độ tin cậy của hệ thống nhiều thiết bị trong báo cáo Evaluation vẫn cần kiểm chứng theo kế hoạch.
