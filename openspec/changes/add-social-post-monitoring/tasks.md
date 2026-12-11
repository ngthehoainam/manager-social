# Checklist triển khai

## 1. Dữ liệu nền và quyền truy cập

- [x] 1.1 Thêm migration D1 cho nền tảng, nhóm, bài, bình luận, hồ sơ tác giả, quan sát tương tác, kết nối và đợt nhập. Kiểm tra migration trên cơ sở dữ liệu trống và cơ sở đã có tài khoản, cùng các khóa duy nhất, liên kết tác giả tùy chọn và quan hệ trong cùng bài.
- [x] 1.2 Thêm hợp đồng và quy tắc chuẩn hóa dùng chung. Kiểm thử ID dưới dạng chuỗi, ngày có hoặc không có giờ, múi giờ nguồn, chỉ số trống so với 0 và đối chiếu nhóm theo nền tảng.
- [ ] 1.3 Bổ sung tài nguyên `social` và hai đường dẫn Electron vào web proxy và API. Kiểm thử phân quyền tại API, Origin cho yêu cầu web, bearer token cho Electron, đường dẫn ngoài danh sách và giới hạn 64 KiB.

## 2. Nền tảng và tài khoản kết nối

- [ ] 2.1 Thêm trang và API quản lý nền tảng, tài khoản kết nối, phạm vi và trạng thái. Kiểm thử thêm, cập nhật và tắt kết nối, tài khoản thiếu quyền và nền tảng chưa có bộ kết nối.
- [ ] 2.2 Lưu bí mật được mã hóa, cấp và thu hồi thông tin xác thực theo phạm vi cho Electron, cung cấp điểm cấp quyền truy cập nguồn. Kiểm thử kết nối hợp lệ, sai phạm vi, hết hạn và thu hồi. Xác nhận phản hồi cấu hình và nhật ký không lộ bí mật.
- [ ] 2.3 Ghi hướng dẫn cấu hình kết nối và chạy API nguồn thử nghiệm bằng biến môi trường mẫu. Kiểm tra có thể cấp quyền và chạy một lần đọc thử theo hướng dẫn.

## 3. Quản lý bài viết và theo dõi

- [ ] 3.1 Thêm API danh sách, bộ lọc có phân trang, trang chi tiết và thao tác bật hoặc tắt theo dõi. Kiểm thử nhóm và khoảng ngày, `is_follow` dùng chung, lịch sử tương tác, chuỗi bình luận và các chỉ số đến sai thứ tự.
- [ ] 3.2 Thêm sidebar hai cấp và các trang danh sách, theo dõi, chi tiết bằng tiếng Việt và tiếng Anh. Kiểm tra bộ lọc vẫn có hiệu lực khi tải lại, điều hướng trên màn hình nhỏ và hai số bình luận có nhãn riêng.
- [ ] 3.3 Thêm API tạo và bổ sung hồ sơ, xác nhận hoặc sửa liên kết tác giả và truy vấn nội dung theo hồ sơ. Kiểm thử hồ sơ thiếu thông tin, lưu căn cứ khi sửa liên kết, giữ liên kết cũ khi bổ sung định danh và từ chối yêu cầu thiếu quyền.
- [ ] 3.4 Thêm trang Hồ sơ tác giả có hai danh sách bài viết và bình luận, cùng liên kết từ chi tiết nội dung. Kiểm tra chuyển trang, trạng thái chưa có dữ liệu và nội dung mới xuất hiện sau lần nhập.

## 4. Nhập CSV

- [ ] 4.1 Thêm đọc CSV UTF-8, xem trước và báo cáo lỗi theo số dòng. Kiểm thử tiêu đề dòng 1 và dòng 3, nội dung có dấu nháy hoặc xuống dòng, và cột số điện thoại hoặc IP bị bỏ qua.
- [ ] 4.2 Áp dụng bản xem trước đã xác nhận qua dịch vụ ghi dùng chung. Kiểm thử nhập lại, ID trùng có số liệu xung đột, thay đổi sau bước xem trước, tham chiếu sai, bình luận tự trỏ, liên kết xác minh được cha và dòng chỉ có tên tác giả.
- [ ] 4.3 Thêm luồng xem trước, xác nhận và lịch sử đợt nhập trên web. Chạy thử fixture bài và bình luận theo thứ tự, đối chiếu tổng dòng thành công, dòng bị bỏ qua và dòng cần xử lý.

## 5. Đồng bộ Electron

- [ ] 5.1 Tạo ứng dụng Electron với màn hình chọn kết nối và chạy đồng bộ. Dùng API nguồn thử nghiệm để kiểm tra đọc theo quyền, hết hạn, thiếu quyền và hiển thị trạng thái khi nguồn từ chối.
- [ ] 5.2 Gửi lô JSON qua dịch vụ ghi dùng chung, chia theo byte và giữ mã lô khi thử lại. Kiểm thử gửi lặp, gửi đồng thời, mã lô trùng khác nội dung và mất mạng sau khi gửi.
- [ ] 5.3 Ghi cách cấu hình URL hệ thống, cấp quyền kết nối và chạy Electron local. Xác nhận có thể thực hiện một lượt đồng bộ qua API nguồn thử nghiệm theo tài liệu.

## 6. Nghiệm thu tích hợp

- [ ] 6.1 Nhập fixture qua CSV rồi đồng bộ cùng bài qua Electron. Xác nhận chỉ còn một bài, số liệu mới cập nhật đúng, trạng thái theo dõi và ghi chú được giữ. Kiểm tra bài viết và bình luận có cùng định danh tác giả vào đúng hồ sơ, còn các dòng trùng tên được giữ để đối chiếu.
- [ ] 6.2 Chạy `npm run typegen`, `npm run check`, `npm run build` và bài kiểm tra luồng Electron. Kiểm tra đặc tả OpenSpec ở chế độ strict và đối chiếu các tình huống nghiệm thu trước khi mở PR.

## Trạng thái tạm dừng — 11/12/2026

- Đã hoàn tất và đánh dấu: **1.1 migration D1** và **1.2 hợp đồng, chuẩn hóa dữ liệu**. Tổng tiến độ được nghiệm thu: **2/18**.
- Đã viết nhưng **chưa đánh dấu hoàn tất**: proxy và xác thực Electron (1.3); API và trang nền tảng, tài khoản kết nối, mã hóa bí mật, cấp token (2.1–2.2); API và trang bài viết, theo dõi, hồ sơ tác giả (3.1–3.4); bộ đọc CSV, xem trước, xác nhận, lịch sử (4.1–4.3); khung Electron và dịch vụ chia lô, thử lại (5.1–5.2). Các phần này cần kiểm thử theo từng tình huống trong checklist trước khi đánh dấu.
- Đã kiểm tra thành công trong phiên này: test migration trên D1 trống và có tài khoản; test chuẩn hóa ID/ngày giờ/chỉ số; test CSV dòng tiêu đề 1/3, dấu nháy, xuống dòng và bỏ qua cột riêng tư; hai test tích hợp API cho bí mật, token, CSV và Electron cùng cập nhật một bài; typecheck các workspace `shared`, `api`, `web`; kiểm tra khóa dịch Việt–Anh. Đây là kiểm tra từng phần, chưa phải nghiệm thu toàn bộ.
- Electron 45.7.0 đã được thêm vào `desktop/package.json` và `package-lock.json`. Gói npm đã cài nhưng binary Electron chưa được tải, chưa chạy giao diện desktop. Chưa có bài test cho dịch vụ đồng bộ và API nguồn thử nghiệm.
- Chưa chạy `npm run typegen`, `npm run check`, `npm run build` hoặc kiểm thử OpenSpec strict sau những thay đổi trong phiên. Chưa chạy migration/deploy trên môi trường production và chưa nhập dữ liệu thật.
- Khi tiếp tục: bắt đầu từ **1.3**, chạy lại typecheck và test hiện có, bổ sung kiểm thử quyền/Origin/64 KiB và kiểm tra proxy; sau đó đi lần lượt các mục chưa đánh dấu. Rà lại đối soát bình luận cha, xác minh URL tác giả, nhập lại số liệu và kết quả theo từng dòng trước khi nghiệm thu 4.2 và 6.1.

## Workflow follow-up

- Trước khi đồng bộ dữ liệu thật, xác nhận nhà cung cấp API, hợp đồng bài viết và bình luận, cách cấp quyền, phạm vi dữ liệu và quyền chuyển dữ liệu vào Manager Social. Bật nguồn thật sau khi thử thành công với phạm vi nhỏ đã được phép.
- Sau khi review code và xác nhận các bài kiểm tra, cập nhật đặc tả theo hành vi đã triển khai rồi archive change. Deploy Cloudflare và migration production theo quy trình phát hành riêng.
