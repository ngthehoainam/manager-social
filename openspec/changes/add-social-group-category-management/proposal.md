# Quản lý nhóm và danh mục cho hồ sơ tác giả và bài viết

## Why

Nhóm mạng xã hội đã xuất hiện trong bộ lọc bài viết, còn danh mục hiện lưu dưới dạng văn bản riêng trên từng bài. Quản trị viên cần dùng nhóm và danh mục để tổ chức và tìm hồ sơ tác giả cũng như bài viết.

## What Changes

- Thêm màn **Nhóm** để xem, thêm, sửa tên và xóa nhóm mạng xã hội theo nền tảng.
- Thêm màn **Danh mục** để xem, thêm, đổi tên và xóa danh mục dùng chung cho hồ sơ tác giả và bài viết.
- Cho phép quản trị viên gán, bỏ gán và lọc theo nhóm hoặc danh mục ở màn **Hồ sơ tác giả** và **Bài viết**. Mỗi hồ sơ và bài có thể có một nhóm cùng nền tảng và một danh mục. Hai bộ lọc có thể dùng đồng thời.
- Nhóm và danh mục dùng để phân loại dữ liệu. Quyền truy cập tiếp tục được xác định theo các quy tắc vai trò và phiên hiện hành.
- Chuyển dữ liệu danh mục cũ sang danh mục có ID và duy trì hỗ trợ trường `category` dạng chuỗi trong API bài viết.
- Yêu cầu xác nhận trước khi xóa. Nếu còn hồ sơ tác giả hoặc bài viết tham chiếu, giữ nguyên dữ liệu và hiển thị lý do.

## Capabilities

### New Capabilities

- `social-group-management` — Quản lý nhóm mạng xã hội theo nền tảng và dùng nhóm để phân loại hồ sơ tác giả, bài viết.
- `social-post-category-management` — Quản lý danh mục dùng chung cho hồ sơ tác giả, bài viết và chuyển đổi danh mục bài viết có sẵn.

### Modified Capabilities

<!-- Các yêu cầu chung hiện hành tiếp tục áp dụng cho hai khả năng mới. -->

## Impact

- Web console, điều hướng, bản dịch, danh sách và trang chi tiết hồ sơ tác giả, bài viết.
- API Social, hợp đồng dữ liệu dùng chung và migration D1 cho nhóm hồ sơ tác giả và danh mục.
- Luồng đọc nhóm của bộ lọc bài viết, nhập CSV và nhập từ desktop cần được kiểm tra hồi quy.
