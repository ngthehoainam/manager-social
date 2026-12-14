# Checklist triển khai

## 1. Dữ liệu nền và quyền truy cập

- [x] 1.1 Thêm migration D1 cho nền tảng, nhóm, bài, bình luận, hồ sơ tác giả, quan sát tương tác, kết nối và đợt nhập. Kiểm tra migration trên cơ sở dữ liệu trống và cơ sở đã có tài khoản, cùng các khóa duy nhất, liên kết tác giả tùy chọn và quan hệ trong cùng bài.
- [x] 1.2 Thêm hợp đồng và quy tắc chuẩn hóa dùng chung. Kiểm thử ID dưới dạng chuỗi, ngày có hoặc không có giờ, múi giờ nguồn, chỉ số trống so với 0 và đối chiếu nhóm theo nền tảng.
- [ ] 1.3 Bổ sung tài nguyên `social` vào web proxy và API. Kiểm thử phân quyền tại API, Origin cho yêu cầu web, đường dẫn ngoài danh sách và giới hạn 64 KiB.

## 2. Nền tảng và tài khoản kết nối

- [x] 2.1 Thêm trang và API quản lý nền tảng, tài khoản kết nối, phạm vi và trạng thái. Kiểm thử thêm, cập nhật và tắt kết nối, tài khoản thiếu quyền và nền tảng chưa có bộ kết nối.
- [ ] 2.2 Lưu bí mật được mã hóa. Kiểm thử kết nối hợp lệ, sai cấu hình và thu hồi kết nối. Xác nhận phản hồi cấu hình và nhật ký không lộ bí mật.
- [ ] 2.3 Ghi hướng dẫn cấu hình kết nối và chạy API nguồn thử nghiệm bằng biến môi trường mẫu. Kiểm tra có thể cấu hình và đọc thử từ API nguồn theo hướng dẫn.

## 3. Quản lý bài viết và theo dõi

- [ ] 3.1 Thêm API danh sách, bộ lọc có phân trang, trang chi tiết và thao tác bật hoặc tắt theo dõi. Kiểm thử nhóm và khoảng ngày, `is_follow` dùng chung, lịch sử tương tác, chuỗi bình luận và các chỉ số đến sai thứ tự.
- [ ] 3.2 Thêm sidebar hai cấp và các trang danh sách, theo dõi, chi tiết bằng tiếng Việt và tiếng Anh. Kiểm tra bộ lọc vẫn có hiệu lực khi tải lại, điều hướng trên màn hình nhỏ và hai số bình luận có nhãn riêng.
- [ ] 3.3 Thêm API tạo và bổ sung hồ sơ, xác nhận hoặc sửa liên kết tác giả và truy vấn nội dung theo hồ sơ. Kiểm thử hồ sơ thiếu thông tin, lưu căn cứ khi sửa liên kết, giữ liên kết cũ khi bổ sung định danh và từ chối yêu cầu thiếu quyền.
- [ ] 3.4 Thêm trang Hồ sơ tác giả có hai danh sách bài viết và bình luận, cùng liên kết từ chi tiết nội dung. Kiểm tra chuyển trang, trạng thái chưa có dữ liệu và nội dung mới xuất hiện sau lần nhập.

## 4. Nhập CSV

- [x] 4.1 Thêm đọc CSV UTF-8, xem trước và báo cáo lỗi theo số dòng. Kiểm thử tiêu đề dòng 1 và dòng 3, nội dung có dấu nháy hoặc xuống dòng, và cột số điện thoại hoặc IP bị bỏ qua.
- [ ] 4.2 Áp dụng bản xem trước đã xác nhận qua dịch vụ ghi dùng chung. Kiểm thử nhập lại, ID trùng có số liệu xung đột, thay đổi sau bước xem trước, tham chiếu sai, bình luận tự trỏ, liên kết xác minh được cha và dòng chỉ có tên tác giả.
- [ ] 4.3 Thêm luồng xem trước, xác nhận và lịch sử đợt nhập trên web. Chạy thử fixture bài và bình luận theo thứ tự, đối chiếu tổng dòng thành công, dòng bị bỏ qua và dòng cần xử lý.

## 5. Nghiệm thu tích hợp web và API

- [ ] 5.1 Chạy `npm run typegen`, `npm run check`, `npm run build` và kiểm tra đặc tả OpenSpec ở chế độ strict. Đối chiếu các tình huống nghiệm thu web/API trước khi mở PR.

- [x] 5.2 Tài liệu hóa và kiểm tra API nhận lô từ ElectronJS bên ngoài. Kiểm tra quyền nhập, kết quả từng dòng, thử lại cùng mã lô, xung đột mã lô và cập nhật cùng bài đã nhập qua CSV.

## Phạm vi ngoài repo

- Ứng dụng desktop Electron và phần đọc dữ liệu nguồn thuộc hệ thống riêng của người dùng. Repo nghiệm thu API nhận lô bằng yêu cầu HTTP và luồng nhập CSV trên web.

## Workflow follow-up

- Trước khi đồng bộ dữ liệu thật, xác nhận nhà cung cấp API, hợp đồng bài viết và bình luận, cách cấp quyền, phạm vi dữ liệu và quyền chuyển dữ liệu vào Manager Social. Bật nguồn thật sau khi thử thành công với phạm vi nhỏ đã được phép.
- Sau khi review code và xác nhận các bài kiểm tra, cập nhật đặc tả theo hành vi đã triển khai rồi archive change. Deploy Cloudflare và migration production theo quy trình phát hành riêng.
