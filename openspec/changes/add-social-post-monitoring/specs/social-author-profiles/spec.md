# Hồ sơ tác giả trên nền tảng

## Purpose

Cho phép người vận hành quản lý thông tin tác giả còn thiếu và theo dõi bài viết, bình luận đã được ghi nhận cho hồ sơ trên cùng nền tảng.

## ADDED Requirements

### Requirement: Tạo và bổ sung hồ sơ tác giả

Hệ thống MUST cho phép người có quyền tạo và cập nhật hồ sơ theo nền tảng. Tên hiển thị, ID tác giả do nền tảng cung cấp, liên kết hồ sơ và ghi chú nghiệp vụ có thể để trống. Hệ thống MUST thể hiện rõ thông tin chưa có và nguồn của định danh đã đối chiếu.

#### Scenario: Tạo hồ sơ thiếu định danh

- **WHEN** người vận hành tạo hồ sơ có nền tảng nhưng chưa có tên, ID hoặc liên kết hồ sơ
- **THEN** hệ thống lưu hồ sơ chờ đối chiếu với ID nội bộ riêng và cho phép bổ sung dữ liệu sau

#### Scenario: Bổ sung định danh từ nguồn

- **WHEN** người vận hành bổ sung định danh đã đối chiếu thuộc cùng nền tảng
- **THEN** hệ thống cập nhật hồ sơ hiện có và giữ các nội dung đã liên kết với hồ sơ

### Requirement: Liên kết tác giả có căn cứ

Hệ thống MUST tự liên kết bài viết và bình luận vào hồ sơ khi dữ liệu nguồn cung cấp ID ổn định trong phạm vi định danh đã biết hoặc liên kết hồ sơ đáng tin cậy cùng nền tảng. Người có quyền MUST có thể đối chiếu và sửa liên kết khi có căn cứ.

#### Scenario: Nhập từ hai nguồn có cùng định danh

- **WHEN** CSV và Electron gửi nội dung có cùng định danh tác giả đã xác minh trong cùng phạm vi định danh
- **THEN** nội dung được liên kết vào cùng một hồ sơ tác giả

#### Scenario: Chỉ trùng tên hiển thị

- **WHEN** nội dung được nhập chỉ có tên hiển thị trùng với một hồ sơ hoặc thiếu thông tin tác giả
- **THEN** nội dung vẫn nhập được, giữ tên từ nguồn nếu có và được đánh dấu chưa xác định liên kết tác giả

#### Scenario: Định danh mâu thuẫn với liên kết đã xác nhận

- **WHEN** dữ liệu mới mâu thuẫn với hồ sơ mà người vận hành đã xác nhận cho một bài hoặc bình luận
- **THEN** hệ thống giữ liên kết đã xác nhận và đưa bản ghi vào đối soát

#### Scenario: Sửa liên kết tác giả sau khi đối chiếu

- **WHEN** người có quyền xác nhận liên kết phù hợp hơn dựa trên ID hoặc liên kết hồ sơ của nguồn
- **THEN** hệ thống cập nhật tác giả của nội dung và ghi nhận người xác nhận, thời điểm và căn cứ đối chiếu

### Requirement: Xem bài viết và bình luận của tác giả

Console MUST cung cấp trang hồ sơ với hai danh sách **Bài viết** và **Bình luận**, sắp xếp theo thời gian đăng khi có. Các danh sách MUST hiển thị nội dung đã liên kết từ CSV hoặc các đợt đồng bộ hiện có.

#### Scenario: Theo dõi nội dung đã nhập

- **WHEN** người vận hành mở hồ sơ có cả bài viết và bình luận đã liên kết
- **THEN** họ thấy mỗi loại nội dung trong danh sách tương ứng, với ngày đăng, nhóm khi có và liên kết đến bài gốc hoặc bài chứa bình luận

#### Scenario: Nội dung mới đi qua đợt nhập hiện có

- **WHEN** CSV hoặc một đợt đồng bộ mới ghi nhận thêm bài viết hay bình luận có liên kết hợp lệ đến hồ sơ
- **THEN** mục mới xuất hiện trong danh sách tương ứng của hồ sơ khi người vận hành tải lại

#### Scenario: Hồ sơ chưa có nội dung liên kết

- **WHEN** người vận hành mở hồ sơ mới tạo hoặc đang chờ đối chiếu
- **THEN** trang hiển thị trạng thái chưa có nội dung liên kết

### Requirement: Quyền truy cập hồ sơ tác giả

Hệ thống MUST kiểm tra quyền trên máy chủ trước khi đọc hoặc cập nhật hồ sơ tác giả và các nội dung liên kết. MVP dùng cùng quyền quản lý bài viết cho các thao tác này.

#### Scenario: Truy cập hồ sơ thiếu quyền

- **WHEN** người dùng không có quyền quản lý bài viết mở trang hồ sơ hoặc gọi API hồ sơ trực tiếp
- **THEN** hệ thống chặn truy cập mà không trả dữ liệu hồ sơ hay nội dung liên kết
