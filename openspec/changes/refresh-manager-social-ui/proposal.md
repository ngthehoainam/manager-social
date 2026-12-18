# Đề xuất làm mới giao diện Manager Social

## Why

Manager Social đã có các thành phần shadcn/ui, nhưng trang đăng nhập, tổng quan và các màn hình nghiệp vụ đang dùng nhiều cách trình bày khác nhau. Một bố cục thống nhất giúp người dùng nhận ra mục hiện tại, thao tác chính và trạng thái của dữ liệu khi chuyển giữa các trang.

## What Changes

- Áp dụng cách bố trí của shadcn/ui cho sidebar, thanh đầu trang, lưới thẻ và vùng nội dung quản trị. Dùng logo, font Inter và màu xanh Manager Social trong theme sáng hiện có. [Dashboard mẫu](https://ui.shadcn.com/examples/dashboard)
- Chuẩn hóa trang đăng nhập, đổi mật khẩu bắt buộc, trang tổng quan và tài khoản cá nhân. Dùng cùng hệ thống khoảng cách, thứ bậc tiêu đề, nút và phản hồi biểu mẫu.
- Áp dụng mẫu bảng, thanh lọc, phân trang, biểu mẫu và trạng thái tải, trống hoặc lỗi cho các màn hình quản trị tài khoản, bài viết, tác giả, nhập dữ liệu, nền tảng và kết nối.

## Capabilities

### New Capabilities

- `web-console-ui` tổ chức thao tác và phản hồi giao diện nhất quán trên các trang xác thực và quản trị hiện có.

### Modified Capabilities

## Impact

Phạm vi triển khai nằm trong workspace `web`, ưu tiên `src/components/ui`, `src/components/layout`, các trang và thành phần nghiệp vụ, cùng từ điển `vi` khi cần nhãn mới. Các giao diện tiếp tục dựa vào route, dữ liệu, quy tắc phân quyền và hợp đồng API hiện có. Nghiệm thu diễn ra trên local với dữ liệu thử và hai vai trò người dùng.
