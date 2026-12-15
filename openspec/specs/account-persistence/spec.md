# Dữ liệu tài khoản và nhật ký thao tác

## Purpose

Ghi lại cách D1 lưu thông tin xác thực và liên kết các thay đổi tài khoản do API thực hiện với người dùng gửi yêu cầu.

## Requirements

### Requirement: Mô hình dữ liệu xác thực trên D1

Các migration MUST tạo bảng tài khoản, phiên đăng nhập, bộ đếm lượt thử và nhật ký thao tác. Dữ liệu tài khoản MUST giới hạn vai trò ở `super_admin` hoặc `branch_manager` và bảo đảm email duy nhất, không phân biệt chữ hoa chữ thường.

#### Scenario: Khởi tạo cơ sở dữ liệu mới

- **WHEN** áp dụng toàn bộ migration hiện có lên D1 trống
- **THEN** cơ sở dữ liệu có các bảng `users`, `sessions`, `login_attempts` và `audit_logs`, cùng các cột theo dõi lần đăng nhập, đổi mật khẩu và yêu cầu đổi mật khẩu

#### Scenario: Bổ sung cờ đổi mật khẩu cho tài khoản đã có

- **WHEN** áp dụng migration bổ sung trên cơ sở dữ liệu đã có tài khoản
- **THEN** cờ `must_change_password` của tài khoản hiện có mặc định là `0`

### Requirement: Lưu mật khẩu dưới dạng băm

Thông tin xác thực MUST lưu giá trị băm mật khẩu sử dụng PBKDF2-SHA256 với salt ngẫu nhiên cho mật khẩu mới. Mật khẩu tạm dạng văn bản MUST chỉ xuất hiện trong phản hồi của thao tác tạo tài khoản hoặc đặt lại mật khẩu qua API.

#### Scenario: Đối chiếu mật khẩu đã lưu

- **WHEN** hệ thống kiểm tra mật khẩu đã nhập cho tài khoản
- **THEN** hệ thống dùng giá trị đã băm để kiểm tra mật khẩu khớp

### Requirement: Ghi nhật ký thay đổi tài khoản từ API

API MUST ghi sự kiện `create`, `update`, `reset_password`, `change_password` hoặc `revoke_sessions` trong cùng batch D1 với thao tác tương ứng. Sự kiện MUST chứa người thao tác, tài khoản đích, loại thực thể `user`, mã yêu cầu và thời điểm ghi.

#### Scenario: Ghi nhận thay đổi thành công

- **WHEN** một thao tác thuộc danh sách trên thành công qua API
- **THEN** cơ sở dữ liệu lưu thay đổi và một bản ghi nhật ký có thể đối chiếu với yêu cầu

#### Scenario: Ghi dữ liệu thất bại

- **WHEN** batch chứa thao tác tài khoản và bản ghi nhật ký thất bại
- **THEN** cả thao tác và bản ghi nhật ký đều không được lưu
