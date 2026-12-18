# Áp dụng giao diện shadcn Next.js Boilerplate cho Manager Social

## Why

Console hiện dùng thanh đầu màu xanh, sidebar sát mép và tổng quan chủ yếu gồm lối tắt. Template Horizon UI được chọn làm mẫu cụ thể cho giao diện mới, với bề mặt zinc và màu chủ đạo xanh coban, sidebar tách khỏi mép màn hình và tổng quan đặt biểu đồ ngay trên bảng dữ liệu.

## What Changes

- Dùng bảng màu sáng và tối của template, thanh đầu nổi, sidebar dạng thẻ, cụm nút tròn và thẻ hồ sơ. Áp dụng các bề mặt, khoảng cách và kiểu chữ tương ứng cho các trang xác thực, tài khoản, danh sách, chi tiết và cài đặt trong `web`.
- Trên tổng quan quản trị, dùng thẻ biểu đồ đường về số bài đã đăng theo tháng và bảng bài viết gần đây. Các lối tắt nghiệp vụ theo vai trò vẫn truy cập được. Tổng quan của `branch_manager` hiển thị thông tin và lối tắt tài khoản phù hợp với quyền của vai trò này.
- Cung cấp dữ liệu thống kê bài viết qua một endpoint chỉ đọc dành cho `super_admin`. Dùng API danh sách bài viết hiện có cho bảng tổng quan.

## Capabilities

### New Capabilities

- `web-social-overview` quy định biểu đồ, bảng bài viết gần đây, nguồn dữ liệu và cách hiển thị theo quyền trên trang tổng quan.

### Modified Capabilities

- `web-brand-identity` dùng bề mặt zinc sáng và tối của template với màu chủ đạo xanh coban. Delta dựa trên yêu cầu đang được đề xuất trong `implement-brand-identity-design-system`.

## Impact

Thay đổi tập trung ở `web` và bổ sung một đường dẫn đọc trong API Social. Console tiếp tục sử dụng tài khoản, phiên đăng nhập, quyền, route và tài nguyên thương hiệu Manager Social hiện có. Thiết kế áp dụng trên nền của hai change `refresh-manager-social-ui` và `implement-brand-identity-design-system`.
