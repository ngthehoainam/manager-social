# Quản lý nhóm mạng xã hội

## Purpose

Cho phép quản trị viên duy trì nhóm mạng xã hội và dùng nhóm để phân loại hồ sơ tác giả và bài viết.

## ADDED Requirements

### Requirement: Truy cập màn quản lý nhóm

Console MUST cung cấp màn **Nhóm** trong **Cấu hình**. Trang và API quản lý nhóm MUST yêu cầu phiên `super_admin` hợp lệ đã hoàn tất yêu cầu đổi mật khẩu. Danh sách MUST hiển thị tên, nền tảng và ID nguồn nếu có, đồng thời cho phép lọc theo nền tảng.

#### Scenario: Xem nhóm đã nhập

- **WHEN** quản trị viên chọn một nền tảng trên màn **Nhóm**
- **THEN** danh sách hiển thị các nhóm của nền tảng đó, gồm nhóm tạo thủ công và nhóm tạo khi nhập dữ liệu

#### Scenario: Truy cập thiếu quyền

- **WHEN** người dùng thiếu phiên, thiếu quyền hoặc đang phải đổi mật khẩu truy cập trang hoặc API
- **THEN** hệ thống áp dụng cơ chế đăng nhập, đổi mật khẩu hoặc từ chối truy cập tương ứng của console Social và chặn thay đổi dữ liệu

### Requirement: Tạo và đổi tên nhóm

Hệ thống MUST yêu cầu tên nhóm có nội dung và nền tảng hợp lệ khi tạo. ID nguồn là chuỗi tùy chọn và MUST duy nhất trong cùng nền tảng khi có giá trị. Khi sửa, hệ thống MUST cho đổi tên nhóm và giữ ID nội bộ, nền tảng và ID nguồn của nhóm.

#### Scenario: ID nguồn trùng trong một nền tảng

- **WHEN** quản trị viên tạo nhóm với ID nguồn đã tồn tại trên nền tảng đã chọn
- **THEN** API trả `409` và giao diện báo lỗi tại biểu mẫu

#### Scenario: Đổi tên nhóm đã có bài viết

- **WHEN** quản trị viên sửa tên nhóm và lưu thành công
- **THEN** bộ lọc, hồ sơ tác giả và bài viết liên quan hiển thị tên mới, còn các liên kết theo ID nhóm được giữ nguyên

#### Scenario: Nhập bài với ID nguồn đã quản lý

- **WHEN** CSV nhập bài với nhóm có sẵn được chọn, hoặc desktop nhập bài với ID nguồn của nhóm đã tồn tại trên cùng nền tảng, và bài chưa được phân nhóm thủ công
- **THEN** bài dùng nhóm hiện có và tên do quản trị viên đặt được giữ nguyên

### Requirement: Phân loại hồ sơ tác giả và bài viết theo nhóm

Quản trị viên MUST có thể gán hoặc bỏ gán một nhóm cùng nền tảng cho từng hồ sơ tác giả và bài viết. Danh sách của mỗi loại MUST cho phép lọc theo nhóm, kết hợp với danh mục và các bộ lọc hiện có. Nhóm chỉ dùng để phân loại. Trang và API MUST áp dụng các quy tắc phân quyền hiện hành.

#### Scenario: Gán nhóm độc lập

- **WHEN** quản trị viên gán nhóm cho hồ sơ hoặc bài viết
- **THEN** đối tượng hiển thị trong kết quả lọc theo nhóm đã chọn, còn các hồ sơ và bài viết liên kết giữ nhóm riêng của chúng

#### Scenario: Nhóm khác nền tảng hoặc đã bị xóa

- **WHEN** quản trị viên lưu với nhóm khác nền tảng hoặc ID nhóm không còn tồn tại
- **THEN** API từ chối yêu cầu và giữ dữ liệu trước khi lưu

#### Scenario: Nhập lại bài đã phân loại thủ công

- **WHEN** quản trị viên đã gán hoặc bỏ gán nhóm của một bài và CSV hoặc desktop nhập lại bài đó
- **THEN** bài giữ lựa chọn nhóm do quản trị viên lưu

#### Scenario: Vai trò thiếu quyền

- **WHEN** tài khoản thiếu quyền truy cập Social gọi API hồ sơ hoặc bài viết kèm bộ lọc nhóm
- **THEN** API từ chối theo quy tắc phân quyền hiện hành

### Requirement: Xóa nhóm theo liên kết hồ sơ và bài viết

Giao diện MUST yêu cầu xác nhận trước khi xóa nhóm. API MUST chỉ xóa nhóm nếu tại thời điểm ghi không có hồ sơ tác giả hoặc bài viết tham chiếu.

#### Scenario: Xóa nhóm đang được sử dụng

- **WHEN** quản trị viên xác nhận xóa nhóm đang được ít nhất một hồ sơ tác giả hoặc bài viết sử dụng
- **THEN** API trả `409`, giao diện báo lý do và các liên kết vẫn còn

#### Scenario: Xóa nhóm chưa được sử dụng

- **WHEN** quản trị viên xác nhận xóa nhóm không có hồ sơ tác giả hoặc bài viết tham chiếu
- **THEN** nhóm biến mất khỏi màn quản lý, các bộ chọn và bộ lọc sau khi tải dữ liệu mới

#### Scenario: Nguồn gửi lại nhóm đã xóa

- **WHEN** một lượt nhập hợp lệ sau đó gửi ID nguồn của nhóm đã xóa
- **THEN** luồng nhập có thể tạo lại nhóm từ nguồn theo quy tắc nhận diện hiện có
