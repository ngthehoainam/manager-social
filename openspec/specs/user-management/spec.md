# Quản lý tài khoản

## Purpose

Xác định quyền quản lý tài khoản, dữ liệu danh sách và kết quả của các thao tác tạo, sửa, đặt lại mật khẩu và thu hồi phiên.

## Requirements

### Requirement: Truy cập theo vai trò

Hệ thống MUST giới hạn trang quản lý tài khoản và nhóm API `/api/v1/users` cho tài khoản `super_admin` đã xác thực và hoàn tất việc đổi mật khẩu bắt buộc, nếu có.

#### Scenario: Người dùng thường truy cập quản lý tài khoản

- **WHEN** tài khoản `branch_manager` có phiên hợp lệ và đã hoàn tất đổi mật khẩu được yêu cầu
- **THEN** hệ thống ẩn mục quản lý tài khoản trong điều hướng, trả trang không tìm thấy khi truy cập trực tiếp và trả `403` với yêu cầu API quản lý tài khoản

### Requirement: Danh sách và tìm kiếm tài khoản

API MUST trả toàn bộ danh sách tài khoản qua `GET /api/v1/users`, sắp xếp theo tên rồi email. Trang quản lý MUST lọc danh sách theo tên hoặc email tại trình duyệt.

#### Scenario: Đọc danh sách bằng API

- **WHEN** quản trị viên có quyền gọi endpoint danh sách
- **THEN** mỗi mục trả `id`, `email`, `name`, `role`, `active`, `must_change_password`, `last_login_at` và `created_at`
- **AND** danh sách không chứa mật khẩu tạm hoặc giá trị băm mật khẩu

#### Scenario: Tìm theo tên hoặc email

- **WHEN** quản trị viên nhập nội dung tìm kiếm
- **THEN** trang lọc theo chuỗi con, bỏ khoảng trắng hai đầu nội dung tìm, không phân biệt hoa thường hoặc dấu tiếng Việt, và cập nhật số kết quả

#### Scenario: Xem trạng thái tài khoản

- **WHEN** danh sách được tải thành công
- **THEN** trang hiển thị tên, email, vai trò, trạng thái hoạt động, lần đăng nhập gần nhất và dấu hiệu bắt buộc đổi mật khẩu khi có

### Requirement: Tạo tài khoản với mật khẩu tạm

API MUST cho phép quản trị viên gọi `POST /api/v1/users` với email hợp lệ, tên dài từ 1 đến 120 ký tự sau khi bỏ khoảng trắng hai đầu và vai trò `super_admin` hoặc `branch_manager`.

#### Scenario: Tạo tài khoản thành công

- **WHEN** quản trị viên cung cấp dữ liệu hợp lệ và email chưa tồn tại
- **THEN** API trả `201` với `data.user` và mật khẩu tạm 16 ký tự trong `data.temporaryPassword`, lưu giá trị băm và đánh dấu tài khoản hoạt động, bắt buộc đổi mật khẩu

#### Scenario: Email đã được sử dụng

- **WHEN** email trùng với tài khoản hiện có, kể cả khi khác chữ hoa chữ thường
- **THEN** API trả `409`

### Requirement: Sửa tên, vai trò và trạng thái tài khoản

API MUST cho phép quản trị viên cập nhật `name`, `role` và `active` của tài khoản khác qua `PATCH /api/v1/users/:id`. Email của tài khoản được giữ nguyên.

#### Scenario: Thay đổi vai trò hoặc khóa tài khoản

- **WHEN** vai trò thực sự thay đổi hoặc yêu cầu cập nhật đặt `active` thành `false`
- **THEN** hệ thống thu hồi tất cả phiên của tài khoản đó và trả thông tin tài khoản đã cập nhật

#### Scenario: Chỉ đổi tên tài khoản đang hoạt động

- **WHEN** quản trị viên cập nhật tên, giữ nguyên vai trò và giữ trạng thái hoạt động
- **THEN** hệ thống cập nhật tên và giữ các phiên hiện tại của tài khoản

#### Scenario: Mở khóa tài khoản

- **WHEN** quản trị viên đặt lại `active` thành `true` cho tài khoản đã khóa
- **THEN** tài khoản có thể đăng nhập bằng mật khẩu còn hiệu lực và các phiên đã thu hồi vẫn vô hiệu

#### Scenario: Quản trị viên tự sửa tài khoản

- **WHEN** quản trị viên gọi endpoint cập nhật cho chính mình
- **THEN** API trả `403`

### Requirement: Đặt lại mật khẩu cho tài khoản khác

API MUST cho phép quản trị viên đặt lại mật khẩu qua `POST /api/v1/users/:id/reset-password`, thay bằng mật khẩu tạm mới và thu hồi toàn bộ phiên của tài khoản đích.

#### Scenario: Đặt lại mật khẩu thành công

- **WHEN** quản trị viên đặt lại mật khẩu của tài khoản khác đang tồn tại
- **THEN** API trả `200` với `data.user` và `data.temporaryPassword`, đánh dấu bắt buộc đổi mật khẩu và giữ nguyên trạng thái hoạt động của tài khoản

#### Scenario: Quản trị viên tự đặt lại mật khẩu

- **WHEN** quản trị viên gọi endpoint đặt lại mật khẩu cho chính mình
- **THEN** API trả `403`

### Requirement: Thu hồi toàn bộ phiên của tài khoản

API MUST cho phép quản trị viên thu hồi tất cả phiên của tài khoản tồn tại qua `POST /api/v1/users/:id/revoke-sessions`.

#### Scenario: Thu hồi phiên của tài khoản đích

- **WHEN** quản trị viên gọi endpoint cho tài khoản tồn tại, kể cả tài khoản của chính mình
- **THEN** API trả `200` với `data.success: true` và xóa tất cả phiên của tài khoản đó mà không đổi mật khẩu hoặc trạng thái hoạt động

#### Scenario: Tài khoản đích không tồn tại

- **WHEN** quản trị viên cập nhật, đặt lại mật khẩu hoặc thu hồi phiên cho một ID không tồn tại
- **THEN** API trả `404`

### Requirement: Thao tác quản trị trên giao diện

Trang quản lý tài khoản MUST cung cấp thao tác tạo và sửa tài khoản. Trang MUST yêu cầu xác nhận khi khóa, mở khóa, đặt lại mật khẩu hoặc thu hồi phiên.

#### Scenario: Xem dòng tài khoản của chính mình

- **WHEN** quản trị viên xem dòng tài khoản của mình
- **THEN** giao diện đánh dấu dòng hiện tại và ẩn menu thao tác của dòng đó

#### Scenario: Nhận mật khẩu tạm

- **WHEN** quản trị viên tạo tài khoản hoặc đặt lại mật khẩu thành công
- **THEN** giao diện hiển thị mật khẩu tạm với nút sao chép, bỏ mật khẩu khỏi hộp thoại khi đóng và tải lại danh sách
