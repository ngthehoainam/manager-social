# Checklist triển khai

## 1. Theme và khung trang

- [ ] 1.1 Định nghĩa token bề mặt zinc, màu chủ đạo xanh coban, trạng thái và focus trong `shadcn.css`. Nối lựa chọn theme với layout locale và nút đổi theme dùng chung. Kiểm tra mặc định sáng, lần render đầu khi đã chọn tối, tải lại và chuyển giữa trang đăng nhập và console.
- [ ] 1.2 Cập nhật `AppShell`, `Sidebar`, `SidebarContent` và `Topbar` thành khung hai cột với sidebar dạng thẻ và thanh đầu nổi. Kiểm tra nhóm điều hướng, mục hiện tại ở route chi tiết, khối hồ sơ và đăng xuất theo hai vai trò ở hai phía breakpoint 1280 px. Thử mở, chọn route và đóng Sheet bằng Escape.
- [ ] 1.3 Áp dụng token và nhịp thiết kế vào primitive bảng, card, bộ lọc, biểu mẫu, dropdown, dialog và thông báo. Kiểm tra tương phản, focus và kích thước điều khiển trên một bảng và một form ở cả hai theme. Cập nhật quy tắc palette, logo và theme trong `BRAND_GUIDELINES.md` theo giao diện mới.

## 2. Thống kê bài viết

- [ ] 2.1 Bổ sung `GET /api/v1/social/dashboard/post-counts` theo hợp đồng trong spec. Kiểm tra 12 tháng đủ và có tổng đúng với fixture gồm tháng trống, `published_at` rỗng, ngày thuần và thời điểm UTC ở ranh giới tháng tại Việt Nam.
- [ ] 2.2 Kiểm tra endpoint bằng phiên thiếu, phiên hết hạn, tài khoản còn bắt buộc đổi mật khẩu, `branch_manager` và `super_admin`. Xác nhận phản hồi bị từ chối không có thống kê và API danh sách, chi tiết bài viết vẫn đáp ứng hành vi hiện có.

## 3. Tổng quan, xác thực và các trang nghiệp vụ

- [ ] 3.1 Nối biểu đồ và bảng trên `/vi` cho `super_admin`. Kiểm tra số đếm với API, bảng có tối đa bảy hàng đúng thứ tự, liên kết chi tiết đúng đích và nhãn thiếu dữ liệu. Thử dữ liệu rỗng, lỗi riêng từng khối và thử lại. Xác nhận `branch_manager` chỉ có phần tài khoản và trang không yêu cầu thống kê hay danh sách bài viết.
- [ ] 3.2 Áp dụng bố cục form của template cho đăng nhập và đổi mật khẩu bắt buộc. Đồng bộ thẻ biểu mẫu `/vi/account` với các bề mặt console. Thử đăng nhập đúng và sai, nút hiện mật khẩu, đổi mật khẩu bắt buộc thành công, đăng xuất và phản hồi đang gửi hoặc lỗi ở cả hai theme.
- [ ] 3.3 Áp dụng bề mặt và khoảng cách đã thiết kế cho quản lý tài khoản, bài viết, bài đã theo dõi, tác giả, nhập CSV, nền tảng và kết nối. Đi qua các thao tác đại diện gồm lọc và phân trang, mở chi tiết, theo dõi, mở và đóng dialog, xem trước CSV và gửi form cài đặt bằng fixture local.

## 4. Nghiệm thu tích hợp

- [ ] 4.1 Chụp màn hình template và web để đối chiếu sidebar, topbar, biểu đồ, bảng và trang đăng nhập ở 1440 CSS px. Kiểm tra thêm 1280, 1279, 768 và 320 CSS px với các theme và vai trò có liên quan. Thử chuỗi tiếng Việt dài, cuộn bảng trong vùng riêng, liên kết bỏ qua điều hướng, thứ tự Tab và focus sau khi đóng lớp nổi.
- [ ] 4.2 Chạy `npm run typegen`, `npm run check` và `npm run build` từ thư mục gốc. Ghi lại kết quả kiểm tra tích hợp và các ảnh nghiệm thu.
