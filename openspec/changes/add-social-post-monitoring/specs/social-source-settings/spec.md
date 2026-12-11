# Cấu hình nền tảng và tài khoản kết nối

## Purpose

Cho phép quản trị viên đăng ký nền tảng và cấp cho Electron quyền đọc dữ liệu từ một tài khoản kết nối đã được phê duyệt.

## ADDED Requirements

### Requirement: Danh mục nền tảng

Console MUST cho phép `super_admin` tạo, cập nhật và bật hoặc tắt nền tảng theo mã duy nhất, tên hiển thị và trạng thái.

#### Scenario: Thêm một nền tảng

- **WHEN** quản trị viên lưu nền tảng với mã chưa dùng
- **THEN** nền tảng có thể được chọn khi nhập dữ liệu và tạo tài khoản kết nối

#### Scenario: Nền tảng chưa hỗ trợ đồng bộ

- **WHEN** nền tảng được tạo nhưng chưa có bộ kết nối tương ứng
- **THEN** trang cấu hình cho biết chưa hỗ trợ đồng bộ API cho nền tảng đó

#### Scenario: Tắt một nền tảng đã có dữ liệu

- **WHEN** quản trị viên tắt nền tảng
- **THEN** hệ thống chặn các kết nối mới qua nền tảng đó và giữ bài viết đã nhập

### Requirement: Quản lý tài khoản kết nối

Console MUST cho phép `super_admin` lưu tài khoản kết nối gắn với nền tảng, loại API nguồn, tên hiển thị và phạm vi được phép đọc. Hệ thống MUST cho phép cấp lại hoặc thu hồi kết nối.

#### Scenario: Lưu và xem lại tài khoản kết nối

- **WHEN** quản trị viên đăng ký kết nối bằng phương thức xác thực mà API nguồn hỗ trợ
- **THEN** hệ thống lưu thông tin xác thực được bảo vệ và chỉ hiển thị thông tin cấu hình, trạng thái và phạm vi kết nối

#### Scenario: Xem thông tin cấu hình bằng tài khoản thiếu quyền

- **WHEN** người dùng không có quyền quản trị mở màn hình hoặc gọi API cấu hình
- **THEN** hệ thống từ chối yêu cầu mà không trả thông tin cấu hình hoặc thông tin xác thực

### Requirement: Quyền đọc API nguồn cho Electron

Hệ thống MUST cấp cho phiên Electron được ủy quyền quyền đọc giới hạn ở tài khoản kết nối, phạm vi và thời hạn được phép. Quyền đọc nguồn và quyền gửi dữ liệu vào Manager Social MUST được kiểm tra riêng.

#### Scenario: Đọc nguồn bằng kết nối hợp lệ

- **WHEN** phiên Electron đã được cấp quyền yêu cầu sử dụng một tài khoản kết nối đang hoạt động
- **THEN** ứng dụng nhận thông tin truy cập giới hạn để gọi API nguồn và hiển thị kết quả kết nối cho người vận hành

#### Scenario: Kết nối bị tắt, thu hồi hoặc hết hạn

- **WHEN** Electron xin quyền truy cập qua kết nối không còn hiệu lực
- **THEN** hệ thống từ chối cấp quyền mới và ứng dụng hiển thị trạng thái cần kết nối lại nếu phù hợp

#### Scenario: Đọc cấu hình thông thường và nhận phản hồi lỗi

- **WHEN** người dùng đọc danh sách cấu hình, xem kết quả đồng bộ hoặc xem lỗi kết nối
- **THEN** dữ liệu trả về và nhật ký không tiết lộ bí mật hoặc thông tin xác thực dài hạn của nguồn
