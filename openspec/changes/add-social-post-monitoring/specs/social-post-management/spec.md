# Quản lý và theo dõi bài viết

## Purpose

Cho phép nhóm vận hành tìm bài viết theo nhóm và theo dõi diễn biến tương tác của các bài đã chọn.

## ADDED Requirements

### Requirement: Danh sách bài viết theo nhóm

Console MUST cung cấp **Danh sách bài viết**, **Theo dõi bài đăng** và **Hồ sơ tác giả** dưới **Quản lý bài viết**, với nội dung theo ngôn ngữ console. Danh sách bài viết MUST hỗ trợ lọc theo nhóm, nền tảng và khoảng ngày đăng.

#### Scenario: Lọc một nhóm theo khoảng thời gian

- **WHEN** người dùng có quyền chọn nền tảng, nhóm và khoảng ngày đăng
- **THEN** danh sách chỉ hiện các bài thỏa bộ lọc, cùng nội dung, liên kết gốc, lượt tương tác và số bình luận từ nguồn khi có

#### Scenario: Bài chỉ có ngày đăng

- **WHEN** bài nhập từ CSV chỉ có ngày và ngày đó thuộc khoảng đang lọc
- **THEN** bài xuất hiện trong kết quả và ngày đăng được hiển thị ở độ chính xác theo ngày

### Requirement: Trạng thái theo dõi dùng chung

Hệ thống MUST lưu `is_follow` dùng chung trên mỗi bài và mặc định tắt cho bài mới. Người dùng có quyền MUST có thể bật hoặc tắt theo dõi. Danh sách theo dõi MUST chỉ hiển thị bài đang bật.

#### Scenario: Bắt đầu và dừng theo dõi

- **WHEN** người vận hành bật theo dõi rồi sau đó tắt theo dõi một bài
- **THEN** bài lần lượt xuất hiện rồi rời danh sách theo dõi, và lịch sử đã lưu của bài vẫn có thể mở từ trang danh sách

#### Scenario: Cập nhật bài qua một lần nhập sau

- **WHEN** CSV hoặc Electron cập nhật dữ liệu nguồn của một bài đã có
- **THEN** trạng thái theo dõi, danh mục và ghi chú đã được chỉnh trên hệ thống giữ giá trị hiện tại

### Requirement: Chi tiết tương tác và bình luận

Trang theo dõi MUST hiển thị số liệu mới nhất có thời điểm quan sát đáng tin cậy và thời gian cập nhật. Trang chi tiết MUST hiển thị lịch sử số liệu đã quan sát và cây bình luận từ các bản ghi đã nhập.

#### Scenario: Số bình luận báo từ nguồn khác số đã thu thập

- **WHEN** nguồn báo tổng số bình luận khác số bình luận đã nhập cho bài
- **THEN** trang hiển thị hai số với nhãn riêng

#### Scenario: Số liệu chưa biết

- **WHEN** nguồn chưa cung cấp một chỉ số
- **THEN** trang hiển thị trạng thái chưa có dữ liệu cho chỉ số đó và vẫn hiển thị số 0 khi nguồn xác nhận giá trị bằng 0

#### Scenario: Bản ghi quan sát đến sai thứ tự

- **WHEN** một lần nhập mang số liệu có thời điểm quan sát cũ hơn số liệu hiện tại
- **THEN** hệ thống hiển thị số liệu cũ trong lịch sử và giữ số liệu mới hơn làm giá trị hiện tại

#### Scenario: Phản hồi có bình luận cha hợp lệ

- **WHEN** bình luận và bình luận cha đã được nhập cho cùng một bài
- **THEN** trang chi tiết hiển thị phản hồi dưới bình luận cha

#### Scenario: Mở hồ sơ từ nội dung

- **WHEN** bài viết hoặc bình luận đang hiển thị đã liên kết với hồ sơ tác giả
- **THEN** người có quyền có thể mở hồ sơ từ tên hiển thị của tác giả hoặc nhãn hồ sơ nếu tên còn trống

### Requirement: Phân quyền quản lý bài viết

Các màn hình và API quản lý bài viết MUST kiểm tra quyền truy cập trên máy chủ. Trong MVP, quyền đọc và cập nhật trạng thái theo dõi thuộc `super_admin` đã có phiên hợp lệ và hoàn tất đổi mật khẩu bắt buộc nếu có.

#### Scenario: Người dùng không có quyền

- **WHEN** người dùng không có quyền quản lý bài viết mở trang hoặc gọi API trực tiếp
- **THEN** hệ thống chặn truy cập mà không trả dữ liệu bài viết
