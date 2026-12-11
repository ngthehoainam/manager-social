# Console đa ngôn ngữ

## Purpose

Mô tả các trang web hiện có, quy tắc điều hướng theo ngôn ngữ và cách console hiển thị theo trạng thái phiên đăng nhập.

## Requirements

### Requirement: Đường dẫn và nội dung theo ngôn ngữ

Web MUST hỗ trợ tiếng Việt (`vi`) và tiếng Anh (`en`), cấu hình `vi` làm mặc định và luôn có tiền tố ngôn ngữ trên đường dẫn trang. Nội dung dịch MUST dùng múi giờ `Asia/Ho_Chi_Minh` khi định dạng ngày giờ.

#### Scenario: Truy cập một trang theo ngôn ngữ được hỗ trợ

- **WHEN** trình duyệt mở một trang có tiền tố `/vi` hoặc `/en`
- **THEN** web dùng từ điển tương ứng và đặt ngôn ngữ tài liệu HTML

#### Scenario: Đổi ngôn ngữ từ giao diện

- **WHEN** người dùng chọn ngôn ngữ khác trong bộ chọn ngôn ngữ
- **THEN** web chuyển sang bản dịch của cùng trang và giữ query string cùng fragment nếu có

### Requirement: Đăng nhập từ giao diện web

Web MUST cung cấp biểu mẫu đăng nhập tại `/{locale}/login` và giữ ngôn ngữ hiện tại khi điều hướng sau đăng nhập.

#### Scenario: Đăng nhập thành công từ biểu mẫu

- **WHEN** API chấp nhận thông tin đăng nhập
- **THEN** web điều hướng đến dashboard, nơi điều kiện phiên và yêu cầu đổi mật khẩu được kiểm tra trước khi hiển thị console

#### Scenario: API từ chối đăng nhập

- **WHEN** API trả `401` hoặc `429` cho yêu cầu đăng nhập
- **THEN** web hiển thị thông báo theo ngôn ngữ hiện tại tương ứng với thông tin đăng nhập không hợp lệ hoặc giới hạn lượt thử

### Requirement: Bảo vệ các trang console

Web MUST yêu cầu phiên hợp lệ để truy cập dashboard `/{locale}`, tài khoản cá nhân `/{locale}/account` và quản lý tài khoản `/{locale}/users`.

#### Scenario: Phiên thiếu hoặc bị từ chối

- **WHEN** người dùng mở trang được bảo vệ mà không có cookie phiên hoặc API thông tin phiên trả `401`
- **THEN** web chuyển đến `/{locale}/login`

#### Scenario: Phiên mất hiệu lực trong khi dùng console

- **WHEN** một yêu cầu API từ giao diện ngoài yêu cầu đăng nhập trả `401`
- **THEN** trình duyệt chuyển về trang đăng nhập theo ngôn ngữ hiện tại

### Requirement: Dashboard và điều hướng console

Web MUST hiển thị dashboard với tiêu đề và mô tả đã bản địa hóa, điều hướng theo quyền và menu cá nhân có liên kết đến tài khoản cùng thao tác đăng xuất.

#### Scenario: Mở menu trên màn hình nhỏ

- **WHEN** người dùng mở menu điều hướng di động và chọn một trang
- **THEN** web chuyển đến trang đã chọn và đóng menu

#### Scenario: Đăng xuất từ menu cá nhân

- **WHEN** API xác nhận đăng xuất thành công
- **THEN** web chuyển người dùng về trang đăng nhập theo ngôn ngữ hiện tại
