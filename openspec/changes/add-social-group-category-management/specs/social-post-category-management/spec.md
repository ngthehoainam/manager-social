# Quản lý danh mục hồ sơ tác giả và bài viết

## Purpose

Cho phép quản trị viên dùng cùng một danh mục để phân loại hồ sơ tác giả và bài viết trên các nền tảng, đồng thời quản lý tên danh mục tại một nơi.

## ADDED Requirements

### Requirement: Truy cập và quản lý danh mục

Console MUST cung cấp màn **Danh mục** trong **Cấu hình** để xem, thêm và đổi tên danh mục dùng chung. Trang và API MUST yêu cầu phiên `super_admin` hợp lệ đã hoàn tất yêu cầu đổi mật khẩu. Tên MUST dài từ 1 đến 120 ký tự sau khi bỏ khoảng trắng hai đầu và duy nhất theo giá trị chính xác sau khi xử lý.

#### Scenario: Tên danh mục đã tồn tại

- **WHEN** quản trị viên tạo hoặc đổi tên danh mục thành một tên đã dùng sau khi bỏ khoảng trắng hai đầu
- **THEN** API trả `409`, giao diện báo lỗi và giữ nội dung biểu mẫu

#### Scenario: Đổi tên danh mục đã dùng

- **WHEN** quản trị viên đổi tên danh mục đang được gán cho hồ sơ tác giả hoặc bài viết
- **THEN** các đối tượng liên quan vẫn tham chiếu cùng ID danh mục và hiển thị tên mới khi đọc lại

#### Scenario: Gọi API thiếu quyền

- **WHEN** người dùng thiếu phiên, thiếu quyền hoặc đang phải đổi mật khẩu gọi API danh mục
- **THEN** API từ chối truy cập theo cơ chế xác thực của Social và chặn thay đổi dữ liệu

### Requirement: Gán và lọc danh mục hồ sơ tác giả và bài viết

Mỗi hồ sơ tác giả hoặc bài viết MUST có tối đa một danh mục. Quản trị viên MUST có thể gán hoặc bỏ gán danh mục cho từng đối tượng và lọc danh sách theo danh mục cùng các bộ lọc hiện có. API MUST hỗ trợ `categoryId` và giữ danh mục khi chỉ cập nhật trường khác. Trang và API MUST áp dụng các quy tắc phân quyền hiện hành.

#### Scenario: Gán hoặc bỏ gán

- **WHEN** quản trị viên đổi hoặc bỏ gán danh mục của một hồ sơ hay bài viết
- **THEN** chi tiết và kết quả lọc phản ánh lựa chọn đã lưu, còn các hồ sơ và bài viết liên kết giữ danh mục riêng của chúng

#### Scenario: Danh mục vừa bị xóa

- **WHEN** quản trị viên lưu với ID danh mục không còn tồn tại
- **THEN** API từ chối yêu cầu, giữ dữ liệu hiện có và giao diện cho phép chọn lại

#### Scenario: Kết hợp nhóm và danh mục

- **WHEN** quản trị viên chọn nhóm và danh mục trong danh sách hồ sơ tác giả hoặc bài viết
- **THEN** danh sách chỉ hiển thị các mục khớp cả hai điều kiện, cùng các bộ lọc khác đang áp dụng

#### Scenario: Xuất bài viết đã lọc

- **WHEN** quản trị viên xuất bài từ danh sách đang lọc theo nhóm hoặc danh mục
- **THEN** dữ liệu xuất áp dụng cùng điều kiện lọc như danh sách

#### Scenario: Nhập lại nội dung bài

- **WHEN** CSV hoặc desktop cập nhật một bài đã được gán danh mục
- **THEN** danh mục hiện tại của bài được giữ nguyên

### Requirement: Xóa danh mục theo liên kết hồ sơ và bài viết

Giao diện MUST yêu cầu xác nhận trước khi xóa danh mục. API MUST chỉ xóa danh mục nếu tại thời điểm ghi không có hồ sơ tác giả hoặc bài viết tham chiếu.

#### Scenario: Xóa danh mục đang được sử dụng

- **WHEN** quản trị viên xác nhận xóa danh mục còn hồ sơ tác giả hoặc bài viết tham chiếu
- **THEN** API trả `409`, giao diện báo lý do và các liên kết vẫn còn

#### Scenario: Xóa danh mục đã bỏ gán

- **WHEN** quản trị viên xác nhận xóa danh mục không còn hồ sơ tác giả hoặc bài viết tham chiếu
- **THEN** danh mục biến mất khỏi màn quản lý, các bộ chọn và bộ lọc sau khi tải dữ liệu mới

### Requirement: Tương thích với danh mục dạng văn bản

Hệ thống MUST chuyển mỗi tên cũ có nội dung thành một danh mục dùng chung, giữ liên kết với các bài tương ứng và coi giá trị trống là chưa phân loại. API bài viết MUST tiếp tục trả `category` là tên hiện tại hoặc `null` và chấp nhận cách ghi bằng chuỗi của client cũ.

#### Scenario: Nhiều bài có cùng danh mục cũ

- **WHEN** dữ liệu có nhiều bài mang cùng tên sau khi bỏ khoảng trắng hai đầu
- **THEN** các bài được gán cùng một ID danh mục và các bài có giá trị trống vẫn chưa phân loại

#### Scenario: Client cũ ghi danh mục dạng chuỗi

- **WHEN** client gửi `category` với tên có nội dung hoặc giá trị trống qua API sửa bài viết
- **THEN** API tìm hoặc tạo danh mục theo tên rồi gán cho bài, hoặc bỏ gán nếu giá trị là `null` hay chỉ có khoảng trắng

#### Scenario: Gửi đồng thời hai dạng dữ liệu

- **WHEN** client gửi cả `categoryId` và `category` trong một yêu cầu sửa bài viết
- **THEN** API trả `400` và giữ nguyên dữ liệu bài
