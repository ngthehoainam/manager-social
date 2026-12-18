# Tổng quan bài viết trên web

## Purpose

Giúp quản trị viên xem xu hướng bài đăng và mở các bài gần đây ngay từ tổng quan Manager Social.

## ADDED Requirements

### Requirement: Bố cục tổng quan theo quyền

Tổng quan MUST hiển thị nội dung phù hợp với quyền truy cập của phiên hiện tại. Tổng quan của `super_admin` MUST xếp thẻ biểu đồ đường toàn chiều rộng trước thẻ bảng bài viết, sau đó đến các lối tắt nghiệp vụ.

#### Scenario: Quản trị viên mở tổng quan

- **WHEN** `super_admin` có phiên hợp lệ mở `/vi`
- **THEN** tổng quan hiển thị biểu đồ bài đã đăng, bảng bài viết gần đây và các lối tắt đến Bài viết, Đã theo dõi và Nhập dữ liệu theo thứ tự đó

#### Scenario: Người quản lý chi nhánh mở tổng quan

- **WHEN** `branch_manager` có phiên hợp lệ mở `/vi`
- **THEN** tổng quan hiển thị thông tin và lối tắt tài khoản cá nhân
- **AND** giao diện và payload của trang không chứa biểu đồ, hàng bài viết hoặc liên kết đến trang quản trị

### Requirement: Biểu đồ số bài đã đăng

Thẻ biểu đồ MUST hiển thị tổng số bài và chuỗi 12 tháng lịch liên tiếp, từ tháng cũ nhất đến tháng hiện tại theo `Asia/Ho_Chi_Minh`. Tổng MUST bằng tổng số bài của 12 tháng. Giá trị từng tháng MUST đọc được bằng văn bản.

#### Scenario: Dữ liệu qua ranh giới tháng

- **WHEN** có bài chỉ có ngày đăng, bài có thời điểm đăng sát đầu tháng và bài thiếu ngày đăng
- **THEN** bài chỉ có ngày được tính theo tháng của ngày đã lưu, bài có thời điểm được tính theo tháng địa phương sau khi đổi múi giờ và bài thiếu ngày được loại khỏi phép đếm
- **AND** tháng không có bài hợp lệ hiển thị giá trị `0`

#### Scenario: Không có bài trong kỳ

- **WHEN** cả 12 tháng có giá trị `0`
- **THEN** thẻ hiển thị tổng `0` và thông báo chưa có bài trong kỳ

#### Scenario: Không tải được thống kê

- **WHEN** yêu cầu thống kê thất bại trong lúc phiên vẫn hợp lệ
- **THEN** thẻ biểu đồ hiển thị lỗi và có cách thử lại
- **AND** bảng bài viết và lối tắt vẫn sử dụng được nếu dữ liệu tương ứng tải thành công

### Requirement: Bảng bài viết gần đây

Bảng MUST hiển thị tối đa bảy bài đầu tiên theo thứ tự của danh sách Bài viết mặc định. Mỗi hàng MUST có liên kết chi tiết, nền tảng, ngày đăng và trạng thái theo dõi. Thẻ bảng MUST có liên kết đến danh sách Bài viết đầy đủ.

#### Scenario: Có dữ liệu bài viết

- **WHEN** danh sách Bài viết có từ bảy bản ghi trở lên
- **THEN** bảng tổng quan hiển thị bảy hàng đầu theo API hiện có và mở đúng chi tiết khi chọn liên kết của một hàng
- **AND** bài thiếu nội dung hoặc ngày đăng có nhãn thay thế phù hợp

#### Scenario: Bảng trống hoặc tải lỗi

- **WHEN** danh sách trả thành công nhưng không có bản ghi, hoặc yêu cầu danh sách thất bại trong lúc phiên hợp lệ
- **THEN** thẻ phân biệt trạng thái chưa có bài với lỗi tải, cung cấp lối đến danh sách đầy đủ và cho phép thử lại nếu tải lỗi
- **AND** biểu đồ và lối tắt vẫn sử dụng được nếu dữ liệu tương ứng tải thành công

### Requirement: Truy cập API thống kê bài đã đăng

API MUST cung cấp `GET /api/v1/social/dashboard/post-counts` chỉ cho `super_admin` có phiên hợp lệ và đã hoàn thành yêu cầu đổi mật khẩu. Phản hồi thành công MUST có `data.months` gồm 12 phần tử `{ month, count }`, với `month` ở dạng `YYYY-MM`, và `data.total` là tổng số bài trong kỳ.

#### Scenario: Đọc thống kê hợp lệ

- **WHEN** `super_admin` đủ điều kiện gọi endpoint
- **THEN** API trả `200`, các tháng theo thứ tự từ cũ đến mới và số đếm nguyên không âm cho từng tháng

#### Scenario: Gọi API với phiên hoặc quyền không phù hợp

- **WHEN** yêu cầu thiếu phiên hợp lệ, còn bắt buộc đổi mật khẩu hoặc đến từ `branch_manager`
- **THEN** API từ chối theo quy tắc xác thực và phân quyền Social hiện có, với `401` cho phiên không hợp lệ và `403` cho phiên hợp lệ thiếu điều kiện
- **AND** phản hồi không chứa thống kê
