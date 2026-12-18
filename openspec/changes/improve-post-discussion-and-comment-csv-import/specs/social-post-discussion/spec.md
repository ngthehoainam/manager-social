# Giao diện bài viết và luồng bình luận

## Purpose

Giúp người vận hành duyệt bài theo dạng feed và đọc toàn bộ thảo luận đã nhập của từng bài trong Manager Social.

## ADDED Requirements

### Requirement: Duyệt bài theo dạng feed

Danh sách Bài viết và Đã theo dõi MUST hiển thị mỗi bài trong một thẻ, có tác giả, ngày đăng, nền tảng, nhóm khi có, nội dung xem trước, số liệu có sẵn và thao tác theo dõi. Thẻ MUST có liên kết đến thảo luận của bài.

#### Scenario: Mở bình luận từ thẻ bài

- **WHEN** người dùng chọn mục bình luận trên thẻ bài
- **THEN** giao diện mở khu vực bình luận tại chi tiết của đúng bài
- **AND** bộ lọc, phân trang và thao tác hiện có vẫn sử dụng được trên danh sách

#### Scenario: Nguồn báo tổng khác số đã nhập

- **WHEN** số bình luận nguồn báo khác số bình luận đã nhập hoặc nguồn không cung cấp tổng
- **THEN** giao diện dùng nhãn riêng cho số từ nguồn và số đã nhập, hiển thị trạng thái chưa biết cho giá trị thiếu và giữ số `0` khi thực sự bằng `0`

### Requirement: Đọc bài và các nhánh thảo luận

Chi tiết bài MUST hiển thị nội dung bài đầy đủ trước khu vực thảo luận. Người dùng MUST có cách đọc tất cả bình luận đã nhập, gồm phản hồi dưới đúng bình luận cha. Mỗi bình luận MUST hiển thị tác giả, nội dung, thời gian và liên kết nguồn khi có dữ liệu tương ứng.

#### Scenario: Có nhiều phản hồi

- **WHEN** một bài có nhiều bình luận hoặc một nhánh phản hồi dài
- **THEN** người dùng có thể mở thêm bình luận và phản hồi đến hết dữ liệu, với thứ tự ổn định khi tải lại
- **AND** nội dung nhiều dòng và chuỗi dài vẫn đọc được ở 320 CSS px, các nút mở thêm sử dụng được bằng bàn phím

#### Scenario: Bình luận cũ có quan hệ không hoàn chỉnh

- **WHEN** dữ liệu đã lưu có bình luận thiếu cha hoặc chu trình quan hệ
- **THEN** giao diện hiển thị mỗi bình luận đúng một lần, đưa bình luận không thể gắn vào nhánh hợp lệ vào khu vực có nhãn riêng và tránh lặp vô hạn

#### Scenario: Chưa nhập bình luận

- **WHEN** bài chưa có bình luận đã nhập
- **THEN** trang hiển thị trạng thái trống và lối mở Nhập bình luận CSV cho người có quyền
- **AND** nút theo dõi, lịch sử tương tác và liên kết bài gốc vẫn truy cập được
