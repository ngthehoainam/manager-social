# Checklist triển khai

## 1. Đọc và nhập CSV trực tiếp

- [x] 1.1 Đối chiếu `parseSocialCsv` với các cột của crawler. Kiểm tra UTF-8 BOM, tiêu đề dòng 1 hoặc 3, ID dài dạng chuỗi, ngày giờ có giây, nội dung quote nhiều dòng, thiếu link tác giả và cột phụ.
- [ ] 1.2 Bổ sung tiếp nhận nhiều phần cho một đợt CSV bình luận và kiểm tra bài đích ở API. Xác minh chỉ ghi sau khi đủ phần, quyền theo đợt, thời hạn, gửi lại phần, giới hạn yêu cầu và dòng sai bài khi nhập từ chi tiết.
- [ ] 1.3 Xác minh quan hệ trong toàn file khi nhập. Dùng fixture gồm gốc tự trỏ, phản hồi tự trỏ, cha nằm sau con ở phần khác, cha có sẵn, cha thiếu hoặc sai bài, và chu trình. Kiểm tra số dòng và lý do lỗi vẫn khớp file.
- [ ] 1.4 Ghi theo thứ tự cha trước con và cập nhật kết quả từng dòng. Kiểm tra gửi lại phần, nhập lại cùng CSV, thay đổi quan hệ trong lúc nhập và giữ luồng nhập bài viết, Electron.

## 2. Giao diện bài viết và nhập bình luận

- [ ] 2.1 Làm thẻ feed dùng chung cho Bài viết và Đã theo dõi. Kiểm tra tác giả, nhóm, ngày, nội dung xem trước, hai số bình luận, liên kết vào thảo luận, bộ lọc, phân trang và trạng thái theo dõi.
- [ ] 2.2 Tổ chức chi tiết bài thành nội dung, thảo luận và lịch sử tương tác. Kiểm tra mở thêm bình luận, mở phản hồi dưới đúng cha, dữ liệu thiếu, dữ liệu có vòng lặp và khả năng dùng bàn phím ở màn hình 320 CSS px.
- [ ] 2.3 Nối luồng chọn file, gửi nhập một lần và báo cáo vào chi tiết bài và trang Nhập dữ liệu. Kiểm tra tệp sai loại, bài nguồn chưa có, dòng sai bài trong luồng khóa đích và cập nhật thảo luận sau khi nhập.

## 3. Nghiệm thu tích hợp

- [ ] 3.1 Với bài đích local đã tồn tại và chưa có các bình luận này, mở file mẫu từ crawler và nhập trực tiếp. Đối chiếu đúng 48 bản ghi, 10 bình luận gốc và 38 phản hồi. Nhập lại và xác minh kết quả trùng cùng số lượng không tăng. Dùng fixture tổng hợp để tái hiện kết quả mà không lưu dữ liệu cá nhân vào repo.
- [ ] 3.2 Kiểm tra màn hình Bài viết, Đã theo dõi, chi tiết bài và thao tác nhập từ desktop đến mobile. Đối chiếu hành vi quản trị hiện có, chạy `npm run check` và `npm run build`, rồi ghi kết quả nghiệm thu.
