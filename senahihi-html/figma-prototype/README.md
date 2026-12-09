# Dựng lại nội dung và nối Prototype

Người dùng xác nhận frame Article W01 bị trống trong Figma. Đã mở lại payload mcp/import.html trong Chrome: W01 có đủ nội dung. Chưa đọc được cây layer Figma để xác định lớp nào bị che, bị cắt hay sai tọa độ sau khi nhập. MCP trả về node chưa chứng minh giao diện hiển thị đúng.

Mở [SUA-FIGMA.html](../SUA-FIGMA.html), chép mã bản sửa 2 và dán thay toàn bộ mã cũ trong [Scripter](https://github.com/rsms/scripter), rồi Run. Không cần chọn frame nguồn.

capture-native.cjs đo HTML thành native-scenes.json: 1.856 phần tử, gồm 505 đoạn chữ và 264 icon vector. native-core.js dùng API Figma tạo trực tiếp frame, chữ, nền, viền, góc bo và SVG. Không lấy nội dung từ frame trống đã nhập.

- Tạo section SenaHiHi · Prototype đã sửa, gồm 22 frame 390 × 844; giữ các section đã có.
- Tải Be Vietnam Pro; dùng Inter nếu family/style tương ứng không có trong Figma.
- Kiểm tra chữ nằm trong vùng nhìn thấy theo absoluteBoundingBox, clipping và trạng thái ẩn. W01 phải có Bà Tư; mọi màn phải hiện tiêu đề.
- Gắn 119 hotspot On click → Navigate to, đặt W01 làm flow đầu tiên và chọn W01; giữ các flow cũ.
- Chạy lại dùng bản sửa 2 đã tạo nếu vượt qua kiểm tra hiển thị. Khi lỗi, xóa section đang dựng và trả lại selection/flow cũ.

Đây là điều hướng qua dữ liệu mẫu cố định. Nhập liệu, bàn phím số, bộ lọc, ẩn/hiện tiền, công tắc, đồng bộ, gửi tin và sao lưu chưa được chuyển thành logic Figma. Có 48 nút không có điều hướng trong controls-without-navigation.json. Lưu khoản trả đi tới W08; duyệt/từ chối quay về Thêm và giữ dữ liệu mẫu. Dùng prototype.html để thử logic nhập và lưu.

**Mã native mới chưa chạy trong file Figma thực tế.** Đã kiểm tra mô phỏng API, paint, tọa độ, font phải tải trước khi tạo chữ, vùng nhìn thấy sau clipping, các liên kết, chạy lại, rollback và bảo toàn nguồn. Đã xem ảnh Chrome dựng từ cùng dữ liệu native cho W01/W03/W19, trong shots/native-*.png. native-preview.html phục vụ kiểm tra bố cục; đây không phải ảnh export Figma.

```bash
PLAYWRIGHT_CORE=/path/to/playwright-core node capture-native.cjs
python3 build.py
node test-native.cjs
```

Node 22 và playwright-core chỉ dùng khi đo, với Chrome tại /usr/bin/google-chrome. Mã Figma không gọi mạng, không có thư viện ngoài. scripter.js có top-level await; connect.js là bản development plugin tùy chọn. scripter-legacy.js, connect-core.js và test.cjs giữ bản tách frame cũ để đối chiếu, không dùng sửa frame trống.

Nguồn API: [TextNode](https://developers.figma.com/docs/plugins/api/TextNode/), [figma](https://developers.figma.com/docs/plugins/api/figma/), [Reaction](https://developers.figma.com/docs/plugins/api/Reaction/), [PageNode](https://developers.figma.com/docs/plugins/api/PageNode/).

## Sửa lỗi tên layer · 2.1

SVG.className là SVGAnimatedString. Khi baseVal rỗng, biểu thức fallback cũ giữ lại đối tượng này và JSON xuất thành name: {} cho cả 264 icon. Đã đổi bước capture sang getAttribute, kiểm tra tên chuỗi khi build và chuẩn hóa tên trong runtime trước khi gán Figma. Bộ kiểm tra setter name nay từ chối object đúng như Figma; đã tái hiện thất bại trước sửa và chạy qua đủ 22 màn/119 liên kết sau sửa, kể cả dữ liệu SVG cũ. Chưa xác nhận chạy lại trong file Figma thực tế.

## Tiến độ và bước chờ · 2.2

Người dùng báo Scripter giữ nút dừng trong thời gian dài, chưa thấy W01. Chưa xác định được bước bị kẹt trong phiên Figma thực tế. Mã mới báo ngay khi bắt đầu, hiện tiến độ tải font/dựng màn/nối nút, chọn và phóng tới W01 ngay sau màn đầu, nhường lượt mỗi 24 phần tử. Đọc danh sách font, tải từng font và nối từng nút có thời hạn 15 giây; lỗi có tên bước. Lời gọi API đồng bộ không thể bị ngắt giữa chừng bằng timer JavaScript.

Dữ liệu cảnh được đóng gói thành JSON.parse với chuỗi chia nhỏ; tránh để TypeScript suy luận cây object lớn. SVG giống nhau được clone: 76 lần parse cho 264 icon. Đã chạy chính mã scripter.js được phát hành trong máy ảo với mô phỏng API nghiêm ngặt và kiểm tra đủ 22 frame/119 liên kết; kiểm tra Promise font/link không trả kết quả vẫn báo lỗi và bảo toàn bản gốc.

Đã kiểm tra compiler TypeScript 3.7.5 từ mã nguồn Scripter đang đối chiếu: bản cũ kiểm tra ngữ nghĩa ~1.156 ms, emit ~463 ms; bản JSON mới kiểm tra ngữ nghĩa ~265 ms, emit ~26 ms trong môi trường Node cục bộ. Đây không phải phép đo trong Figma hay bằng chứng nguyên nhân treo. Typings Scripter cũ còn chẩn đoán kiểu nhưng compiler tạo được output, và kiểm tra thực thi mã đóng gói với mô phỏng API đạt. Phiên bản Scripter của người dùng chưa xác minh.

Đóng cửa sổ Scripter cũ, mở lại và dán toàn bộ mã từ trang hướng dẫn bản 2.2. Chưa xác nhận bản này chạy xong trên Figma thật.

## Lỗi tại nút đầu tiên · 2.3

Người dùng đã qua bước dựng/kiểm tra 22 màn, lỗi tại nút đầu tiên; catch cũ chỉ đọc error.message và hiện undefined. Chưa biết giá trị từ chối gốc vì bản cũ đã làm mất ngữ cảnh. Mã mới giữ lỗi dạng chuỗi, đối tượng hoặc undefined kèm phương thức, mã màn, nhãn nút và ID đích.

Scripter manifest được đối chiếu không khai báo documentAccess dynamic-page. Theo Plugin API, reactions có thể gán trực tiếp trong ngữ cảnh cũ, còn dynamic-page dùng setReactionsAsync. Mã ưu tiên gán trực tiếp; hỗ trợ cả actions và action đơn, rồi thử API async khi cần. Sau mỗi lần gán phải đọc lại đúng ON_CLICK/NAVIGATE/destinationId mới tính thành công. Phương thức hoạt động được dùng cho các nút còn lại. Nguồn: [Reaction](https://developers.figma.com/docs/plugins/api/Reaction/), [Scripter manifest](https://github.com/rsms/scripter/blob/master/src/figma-plugin/manifest.json). Phiên bản plugin người dùng vẫn chưa xác minh trực tiếp.

Khi nối lỗi, giữ section đã dựng với trạng thái rendered; lần chạy tiếp dùng lại cùng frame và hotspot đã đánh dấu, không dựng lại UI hay tạo hotspot trùng. Khi dựng nội dung chưa xong mà lỗi thì vẫn dọn section đang dựng và giữ bản gốc. Chỉ ghi ready sau khi đọc lại đủ liên kết và đặt flow thành công.

Chín nhóm kiểm tra native đạt: gồm bốn tổ hợp phương thức/schema API, đọc lại liên kết, lỗi nguyên thủy, giữ 22 màn khi nối thất bại, chạy tiếp không dựng lại/không trùng hotspot và thực thi nguyên mã phát hành. Chưa xác nhận bản 2.3 chạy thành công trong file Figma thực tế.

## Loại liên kết về chính màn đang mở · 2.4

Lỗi thực tế báo NAVIGATE phải đến một top-level frame khác trên cùng trang. Đối chiếu nhãn Khách hàng trên W01 xác định nút đang trỏ về chính W01. Có đúng năm liên kết như vậy: W01 Khách hàng, W11 Đổi người ghi sổ, W12 dòng đồng bộ, W16 Hôm nay và W19 Thêm.

Đã loại năm liên kết khỏi bản đồ, còn 114; giữ khóa hotspot theo vị trí trước khi lọc để chạy tiếp đúng dữ liệu 2.3. Runtime cũng chặn đích có cùng mã hoặc cùng ID frame và dọn hotspot tự điều hướng còn lại từ lần lỗi. Lưu linkVersion để cập nhật cả section cũ đã ready khi cần.

Mở [NOI-NUT-FIGMA.html](../NOI-NUT-FIGMA.html), chép mã scripter-rewire.js khoảng 32 KB, thay mã cũ trong Scripter rồi Run. Mã chỉ dùng lại 22 màn đã có, không chứa dữ liệu cảnh và không dựng lại UI. Nếu không tìm thấy section đã dựng thì báo rõ; mã đầy đủ vẫn ở SUA-FIGMA.html.

Đã tái hiện chính xác thông báo lỗi người dùng bằng kiểm tra mock từ chối NAVIGATE về cùng frame. Sau sửa, 11 nhóm kiểm tra đạt, gồm đích khác frame/cùng trang, dữ liệu cũ 119 liên kết, dọn hotspot tự điều hướng đã lỗi, giữ ID section/frame và chạy mã nối tiếp không vẽ lại. Chưa xác nhận lần chạy 2.4 thành công trong Figma thực tế.
