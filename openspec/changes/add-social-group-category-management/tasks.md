# Tasks

## 1. API nhóm mạng xã hội

- [x] 1.1 Bổ sung tạo nhóm, đổi tên và giữ hợp đồng danh sách hiện có. Kiểm tra lọc theo nền tảng, tên trống, ID nguồn trùng trong cùng nền tảng, ID dạng chuỗi và giới hạn quyền ở `tests/social.integration.mjs`.
- [ ] 1.2 Thêm bộ chọn nhóm cùng nền tảng cho CSV bài viết, truyền ID nhóm vào parser và giữ luồng desktop theo ID nguồn. Kiểm tra cả hai luồng tiếp tục dùng cùng nhóm sau khi đổi tên.

## 2. Dữ liệu và API danh mục

- [x] 2.1 Thêm schema, khóa ngoại, chỉ mục và backfill danh mục. Kiểm tra trong `tests/social-migration.test.mjs` với cơ sở trống, tên lặp hoặc khác hoa thường, tab, xuống dòng, khoảng trắng không ngắt và dữ liệu Social đã liên kết.
- [x] 2.2 Thêm API danh sách, tạo và đổi tên danh mục, cùng thao tác xóa cho cả nhóm và danh mục. Kiểm tra quyền, lỗi trùng, đổi tên khi đang dùng, xóa bản ghi chưa được dùng và trả `409` khi còn hồ sơ hoặc bài viết tham chiếu.
- [ ] 2.3 Tích hợp `groupId` và `categoryId` vào API hồ sơ và bài viết, giữ tương thích trường `category` cũ của bài. Kiểm tra gán, bỏ gán, nhóm khác nền tảng, ID đã xóa, gửi hai dạng danh mục, cập nhật từng trường và giữ phân loại khi nhập lại hoặc khi đổi liên kết tác giả.
- [ ] 2.4 Áp dụng bộ lọc nhóm và danh mục cho danh sách hồ sơ, danh sách bài và xuất bài. Kiểm tra bộ lọc kết hợp, tổng phân trang, bộ lọc nền tảng và phản hồi với phiên thiếu quyền.
- [ ] 2.5 Chuẩn bị hướng dẫn triển khai và rollback. Kiểm tra local quy trình tạm dừng ghi, migration, đối soát các thay đổi từ API cũ, đọc từ API mới và rollback.

## 3. Web console

- [ ] 3.1 Thêm màn **Nhóm** dưới **Cấu hình**, gồm danh sách, lọc nền tảng, thêm, sửa và xác nhận xóa. Kiểm tra trạng thái trống, lỗi trùng ID nguồn, lỗi đang sử dụng và danh sách cập nhật sau khi lưu hoặc xóa.
- [ ] 3.2 Thêm màn **Danh mục** dưới **Cấu hình**, gồm danh sách, thêm, đổi tên và xác nhận xóa. Kiểm tra trạng thái trống, lỗi tên trùng, lỗi đang sử dụng và dữ liệu sau khi tải lại.
- [ ] 3.3 Thêm bộ chọn nhóm và danh mục vào chi tiết hồ sơ tác giả và bài viết. Kiểm tra gán, bỏ gán, nhóm hoặc danh mục bị xóa trước khi lưu và các luồng theo dõi, bình luận, liên kết tác giả trên các màn liên quan.
- [ ] 3.4 Thêm bộ lọc nhóm và danh mục cho danh sách Hồ sơ tác giả và Bài viết. Kiểm tra chọn đồng thời, phân trang, xóa bộ lọc, trạng thái trống và tính nhất quán với xuất bài viết.

## 4. Kiểm tra tích hợp

- [ ] 4.1 Chạy `npm run check`. Kiểm tra qua proxy web bằng phiên quản trị và phiên thiếu quyền. Dùng menu desktop và di động, đổi tên rồi lọc hồ sơ và bài viết, kiểm tra chỉ xóa được nhóm hoặc danh mục sau khi bỏ hết liên kết.
