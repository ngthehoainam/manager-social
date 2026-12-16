# Xác thực và phiên đăng nhập

## Purpose

Xác định cách hệ thống xác thực tài khoản, cấp phiên đăng nhập và kiểm tra hiệu lực của phiên khi người dùng truy cập API.

## Requirements

### Requirement: Đăng nhập bằng email và mật khẩu

API MUST cung cấp `POST /api/v1/auth/login`, kiểm tra định dạng email, chuẩn hóa email về chữ thường và chấp nhận mật khẩu dài từ 1 đến 128 ký tự. Chỉ tài khoản đang hoạt động có mật khẩu khớp mới được cấp phiên.

#### Scenario: Đăng nhập hợp lệ

- **WHEN** người dùng gửi email hợp lệ và mật khẩu đúng của một tài khoản đang hoạt động
- **THEN** API trả `200` với `data.expiresAt` là thời điểm hết hạn tính theo giây Unix, đặt cookie phiên và cập nhật lần đăng nhập gần nhất

#### Scenario: Đăng nhập bằng mật khẩu tạm

- **WHEN** tài khoản đang hoạt động có cờ bắt buộc đổi mật khẩu và người dùng nhập đúng mật khẩu tạm
- **THEN** API cấp phiên để người dùng có thể xem thông tin phiên, đổi mật khẩu hoặc đăng xuất

#### Scenario: Thông tin đăng nhập không hợp lệ

- **WHEN** dữ liệu có định dạng hợp lệ nhưng email không tồn tại, mật khẩu sai hoặc tài khoản đã bị khóa
- **THEN** API trả `401` với cùng thông báo thông tin đăng nhập không hợp lệ

#### Scenario: Dữ liệu gửi lên sai định dạng

- **WHEN** email hoặc mật khẩu không thỏa điều kiện đầu vào
- **THEN** API trả `400`

### Requirement: Giới hạn lượt đăng nhập

API MUST đếm lượt đăng nhập hợp lệ về định dạng theo email trong cửa sổ 15 phút, đồng thời đếm theo địa chỉ IP khi nhận được `CF-Connecting-IP`.

#### Scenario: Vượt giới hạn

- **WHEN** có lượt thứ 11 theo email hoặc lượt thứ 51 theo IP trong cửa sổ tương ứng
- **THEN** API trả `429`

#### Scenario: Đăng nhập thành công trong giới hạn

- **WHEN** API tạo phiên thành công
- **THEN** hệ thống xóa bộ đếm theo email đó và giữ bộ đếm IP còn hiệu lực

### Requirement: Cookie phiên và JWT

API MUST lưu phiên trong D1 với thời hạn 7 ngày và chuyển JWT qua cookie `tv_session` có `HttpOnly`, `SameSite=Lax` và `Path=/`. Cookie MUST có `Secure` ngoài môi trường phát triển.

#### Scenario: Phát hành phiên

- **WHEN** API cấp phiên mới
- **THEN** JWT dùng HS256, mang định danh tài khoản và phiên, thời điểm hết hạn, issuer `manager-social-api` và audience `manager-social-web`

#### Scenario: Thiếu cấu hình ký

- **WHEN** yêu cầu đăng nhập hợp lệ về định dạng nhưng `JWT_SECRET` thiếu hoặc ngắn hơn 32 ký tự
- **THEN** API trả `503`

### Requirement: Kiểm tra phiên và trả thông tin người dùng

API MUST xác thực cả JWT lẫn phiên D1 trước khi cho phép truy cập endpoint được bảo vệ. Phiên D1 phải thuộc tài khoản trong JWT, còn hạn và gắn với tài khoản đang hoạt động.

#### Scenario: Đọc tài khoản của phiên hợp lệ

- **WHEN** người dùng gọi `GET /api/v1/auth/me` với cookie hợp lệ
- **THEN** API trả `200` với `data` gồm `id`, `name`, `email`, `role` và cờ boolean `mustChangePassword`

#### Scenario: Phiên không còn hiệu lực

- **WHEN** cookie thiếu, JWT sai hoặc hết hạn, hoặc phiên D1 không còn hợp lệ
- **THEN** API trả `401`

### Requirement: Đăng xuất khỏi phiên hiện tại

API MUST cho phép người dùng có phiên hợp lệ gọi `POST /api/v1/auth/logout` để thu hồi phiên hiện tại và xóa cookie phiên.

#### Scenario: Đăng xuất khi có nhiều thiết bị

- **WHEN** người dùng đăng xuất từ một trong các phiên hợp lệ của mình
- **THEN** API trả `200` với `data.success: true`, vô hiệu hóa phiên đó và giữ các phiên khác
