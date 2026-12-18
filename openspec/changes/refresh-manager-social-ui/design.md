# Thiết kế giao diện theo shadcn/ui

## Context

Workspace `web` dùng Next.js App Router, Tailwind và shadcn/ui `new-york` với Radix. `shadcn.css` là nguồn token, còn `globals.css` chứa nhiều kiểu riêng cho bố cục và từng loại trang. `AppShell`, `SidebarContent`, `PageHeading`, `DataTable`, `ListToolbar` và `FormField` là các điểm ghép đã có. UI hiện phục vụ `/vi` và dùng từ điển `web/messages/vi.json`. Chi tiết mục tiêu nằm trong [đề xuất](proposal.md).

## Goals / Non-Goals

Phạm vi kỹ thuật là lớp giao diện trong `web`. Bố cục mới dùng logo, font Inter và theme sáng của Manager Social. Các màn hình tiếp tục đọc và ghi qua API, route, quyền và quy tắc xác thực hiện có. Tổng quan dùng các tác vụ và dữ liệu hiện có của Manager Social.

## Decisions

1. **Token làm nguồn chung.** Chuẩn hóa nhịp 4–8 px, bo góc, viền, độ nổi nhẹ, chữ phụ và vòng focus qua token trong `shadcn.css`. Dùng thẻ trắng trên nền trung tính, xanh cho thao tác chính và ngữ cảnh đang chọn. Giữ màu trạng thái đi cùng nhãn hoặc biểu tượng. Áp dụng variant của Button, Badge, Card, Field và Alert hiện có để mỗi màn hình nhận cùng một cập nhật. [Theming](https://ui.shadcn.com/docs/theming)
2. **Một cấu trúc console cho mọi route.** Trên desktop dùng sidebar cố định theo chiều cuộn, thanh đầu gọn và vùng nội dung co giãn. Sidebar trắng, mục chọn xanh nhạt và thanh đầu giữ màu xanh theo hồ sơ nhận diện. Ở màn hình hẹp dùng Sheet hiện có, cùng nội dung điều hướng và cùng quy tắc quyền. Tiêu đề trong nội dung là `h1` chính, thanh đầu cung cấp ngữ cảnh ngắn và menu tài khoản. [Sidebar](https://ui.shadcn.com/docs/components/sidebar)
3. **Trang đăng nhập, đổi mật khẩu và tài khoản.** Thiết kế card biểu mẫu ưu tiên trường nhập và nút gửi. Desktop dùng vùng nhận diện thương hiệu cạnh biểu mẫu đăng nhập, mobile đưa nhận diện vào đầu form một cột. Giữ nút xem mật khẩu, phản hồi kiểm tra, trạng thái chờ và liên kết phù hợp với luồng hiện tại. [Field](https://ui.shadcn.com/docs/components/field)
4. **Tổng quan tập trung vào tác vụ.** Dùng khối tiêu đề gọn và lưới thẻ truy cập nhanh. Quản trị viên nhìn thấy lối vào bài viết, theo dõi và nhập dữ liệu. Người dùng thường nhìn thấy lối vào tài khoản của mình. Mẫu thẻ của shadcn/ui giúp thiết lập nhịp nội dung cho các màn hình khác. [Dashboard mẫu](https://ui.shadcn.com/examples/dashboard)
5. **Bảng, bộ lọc và biểu mẫu thống nhất.** Dùng `PageHeading` cho tiêu đề và hành động chính, `ListToolbar` cho tìm kiếm và bộ lọc, `Table` hoặc `DataTable` để trình bày hàng dữ liệu. Ở trang render phía máy chủ, dùng phần trình bày chia sẻ phù hợp với App Router và giữ phần tương tác ở client như hiện tại. Tái sử dụng `ErrorNotice`, `LoadingState`, Badge và Dialog ở nơi có hành vi tương ứng. [Table](https://ui.shadcn.com/docs/components/table)

## Risks / Trade-offs

- CSS dùng chung có thể tác động lên màn hình ngoài phạm vi của một task. Kiểm tra ngay các trang xác thực, tổng quan, quản trị tài khoản và bài viết sau khi đổi token hoặc primitive.
- Tên người dùng, email và nội dung bài viết dài có thể đẩy rộng khung. Cho phép nội dung xuống dòng hoặc thu gọn theo ngữ cảnh, giới hạn cuộn ngang trong vùng bảng và thử với dữ liệu dài ở 320 px.
- Thay đổi cấu trúc Sheet, Dropdown và Dialog có thể làm mất focus. Tái sử dụng primitive Radix và thử Tab, Shift+Tab, Escape, cũng như điểm focus sau khi đóng.
- Hai thay đổi OpenSpec về nhận diện và theo dõi bài viết vẫn đang mở. Bộ nhận diện hiện có là nền của đề xuất này, còn danh mục màn hình dựa trên các route đã có trong workspace. Đối chiếu các phần dùng chung trước khi tích hợp để tránh sửa lặp.

## Migration Plan

Triển khai theo thứ tự token và khung trang, màn hình đăng nhập và tổng quan, danh sách cùng biểu mẫu, rồi nghiệm thu trên local. Bản triển khai sau nghiệm thu là một thay đổi frontend. Khi cần hoàn tác có thể dùng lại phiên bản frontend trước đó với cùng dữ liệu và API.
