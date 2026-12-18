# Giao diện web Manager Social

## Purpose

Thống nhất cách người dùng định hướng, đọc dữ liệu và thực hiện thao tác trên các màn hình xác thực và quản trị Manager Social.

## ADDED Requirements

### Requirement: Ngữ cảnh trang và thao tác chính

Giao diện MUST có tiêu đề chính cho nội dung hiện tại và thể hiện rõ thao tác chính khi màn hình có thao tác đó. Console MUST hiển thị mục điều hướng hiện hành theo đường dẫn và quyền của người dùng.

#### Scenario: Mở trang danh sách hoặc trang chi tiết

- **WHEN** người dùng mở danh sách bài viết hoặc chi tiết bài viết
- **THEN** vùng nội dung hiển thị tiêu đề phù hợp và nhóm Bài viết trong điều hướng cho biết người dùng đang ở đâu
- **AND** thao tác chính có nhãn rõ và nằm cạnh tiêu đề hoặc bộ lọc tùy ngữ cảnh

#### Scenario: Xem tổng quan theo vai trò

- **WHEN** quản trị viên hoặc người dùng thông thường mở tổng quan
- **THEN** các thẻ truy cập nhanh chỉ dẫn đến những tác vụ phù hợp với quyền hiện có của người dùng đó

### Requirement: Biểu mẫu và phản hồi thao tác

Biểu mẫu MUST hiển thị nhãn trường, lỗi và trạng thái đang xử lý theo cách nhất quán trên trang xác thực, tài khoản và cài đặt. Trạng thái cần phân biệt bằng văn bản hoặc biểu tượng có nhãn.

#### Scenario: Gửi biểu mẫu đăng nhập

- **WHEN** người dùng gửi email và mật khẩu
- **THEN** nút gửi thể hiện trạng thái xử lý cho đến khi API phản hồi
- **AND** khi API từ chối, lỗi tiếng Việt hiển thị cạnh biểu mẫu và người dùng có thể thử lại

#### Scenario: Sử dụng biểu mẫu bằng bàn phím

- **WHEN** người dùng chuyển focus qua biểu mẫu, mở hộp thoại hoặc đóng hộp thoại bằng Escape
- **THEN** focus luôn nhìn thấy được, nhãn trường đọc được bằng công nghệ hỗ trợ và focus trở về nút mở khi hộp thoại đóng

### Requirement: Trạng thái danh sách có thể phân biệt

Danh sách quản trị MUST giúp người dùng phân biệt đang tải, chưa có bản ghi, bộ lọc không khớp và lỗi tải dữ liệu ở nơi mỗi trạng thái có thể xảy ra.

#### Scenario: Không có kết quả từ bộ lọc

- **WHEN** người dùng lọc danh sách bài viết hoặc tài khoản và không có bản ghi phù hợp
- **THEN** vùng dữ liệu hiển thị thông báo tương ứng và các bộ lọc hiện tại vẫn truy cập được để điều chỉnh

#### Scenario: Dữ liệu tải lỗi

- **WHEN** trang danh sách gặp lỗi tải dữ liệu
- **THEN** vùng phản hồi hiển thị lỗi và cung cấp thao tác thử lại ở nơi màn hình hỗ trợ tải lại

### Requirement: Thao tác trên màn hình hẹp

Giao diện MUST duy trì khả năng truy cập menu, biểu mẫu và thao tác chính tại chiều rộng 320 CSS px.

#### Scenario: Mở điều hướng và thao tác với bảng trên mobile

- **WHEN** người dùng mở trang quản trị ở chiều rộng 320 CSS px
- **THEN** sidebar mở từ nút có nhãn truy cập, tự đóng sau khi chọn trang và thanh lọc xuống dòng khi cần
- **AND** phần cuộn ngang của bảng rộng nằm trong vùng bảng và trang vẫn vừa chiều rộng màn hình
