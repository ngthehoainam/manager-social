# Tài khoản cá nhân

## Purpose

Mô tả thông tin người dùng xem được về tài khoản của mình, quy trình tự đổi mật khẩu và bước bắt buộc thay mật khẩu tạm.

## Requirements

### Requirement: Xem hồ sơ cá nhân

Trang `/{locale}/account` MUST hiển thị tên, email và nhãn vai trò của người đang đăng nhập, cùng biểu mẫu đổi mật khẩu.

#### Scenario: Mở trang tài khoản từ thanh điều hướng

- **WHEN** người dùng có phiên hợp lệ và đã hoàn tất việc đổi mật khẩu bắt buộc, nếu có
- **THEN** họ có thể mở trang tài khoản từ menu cá nhân và xem thông tin hồ sơ của mình

### Requirement: Đổi mật khẩu với mật khẩu hiện tại

API MUST cung cấp `POST /api/v1/auth/change-password` cho người dùng đã xác thực, yêu cầu mật khẩu hiện tại đúng và mật khẩu mới dài từ 12 đến 128 ký tự, khác mật khẩu hiện tại.

#### Scenario: Đổi mật khẩu thành công

- **WHEN** người dùng gửi mật khẩu hiện tại đúng và mật khẩu mới hợp lệ
- **THEN** API trả `200` với `data.success: true`, lưu mật khẩu mới dưới dạng băm, cập nhật thời điểm đổi mật khẩu và bỏ cờ bắt buộc đổi mật khẩu
- **AND** phiên đang đổi mật khẩu tiếp tục có hiệu lực, còn mọi phiên khác của tài khoản bị thu hồi

#### Scenario: Từ chối mật khẩu sai hoặc không đủ điều kiện

- **WHEN** mật khẩu hiện tại sai hoặc dữ liệu đổi mật khẩu không thỏa điều kiện
- **THEN** API trả `400` và không đổi mật khẩu

#### Scenario: Vượt giới hạn đổi mật khẩu

- **WHEN** cùng một tài khoản gửi lượt thứ sáu có dữ liệu hợp lệ về định dạng trong cửa sổ 15 phút
- **THEN** API trả `429`

### Requirement: Xác nhận mật khẩu mới trên web

Biểu mẫu web MUST yêu cầu xác nhận mật khẩu mới và hiển thị trạng thái các điều kiện về độ dài, khác mật khẩu hiện tại và khớp ô xác nhận.

#### Scenario: Mật khẩu xác nhận chưa khớp

- **WHEN** người dùng gửi biểu mẫu với hai ô mật khẩu mới không khớp
- **THEN** giao diện hiển thị lỗi xác nhận và không gửi yêu cầu đổi mật khẩu

#### Scenario: Đổi mật khẩu từ trang cá nhân

- **WHEN** yêu cầu đổi mật khẩu trên trang tài khoản thành công
- **THEN** giao diện hiển thị thông báo thành công và xóa nội dung các ô mật khẩu

### Requirement: Thay mật khẩu tạm trước khi vào khu vực quản trị

Web MUST chuyển người dùng có cờ `mustChangePassword` sang `/{locale}/change-password` trước khi hiển thị console. API quản lý tài khoản MUST từ chối phiên còn cờ này.

#### Scenario: Tài khoản vừa tạo hoặc vừa được đặt lại mật khẩu

- **WHEN** người dùng đăng nhập bằng mật khẩu tạm và truy cập console
- **THEN** web chuyển đến trang đổi mật khẩu bắt buộc, hiển thị email đang đăng nhập và cho phép đổi mật khẩu hoặc đăng xuất
- **AND** mọi yêu cầu đến các endpoint quản lý tài khoản trả `403`

#### Scenario: Hoàn tất bước bắt buộc

- **WHEN** người dùng đổi mật khẩu thành công từ trang đổi bắt buộc
- **THEN** web chuyển người dùng về dashboard theo ngôn ngữ đang dùng

#### Scenario: Truy cập trực tiếp khi đã hoàn tất

- **WHEN** người dùng có phiên hợp lệ và không còn cờ bắt buộc mở trang đổi mật khẩu bắt buộc
- **THEN** web chuyển họ đến trang tài khoản cá nhân
