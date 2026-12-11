# Quản lý và theo dõi bài viết mạng xã hội

## Why

Dữ liệu bài viết, bình luận và tương tác đang nằm trong các tab Google Sheets theo kỳ. Manager Social cần tập trung dữ liệu này để người vận hành tìm theo nhóm, chọn bài theo dõi và đối chiếu tương tác từ dữ liệu nhập tay hoặc đồng bộ.

## What Changes

- Thêm mục **Quản lý bài viết** với **Danh sách bài viết**, **Theo dõi bài đăng** và **Hồ sơ tác giả**. Danh sách lọc theo nhóm, nền tảng và ngày đăng. Trang theo dõi hiển thị bài có `is_follow = true`, số liệu và cây bình luận.
- Cho phép lưu hồ sơ tác giả theo nền tảng ngay cả khi thiếu thông tin. Trang hồ sơ liên kết các bài đăng và bình luận đã nhập qua CSV hoặc đợt đồng bộ hiện có, đồng thời cho phép bổ sung thông tin khi có căn cứ từ nguồn.
- Thêm **Cấu hình → Nền tảng** và **Cấu hình → Tài khoản kết nối**. Quản trị viên cấu hình tài khoản để Electron đọc từ API nguồn được cấp quyền.
- Thêm hai luồng nhập dùng chung quy tắc chuẩn hóa. Người vận hành xem trước và xác nhận file CSV. Electron đọc API nguồn và gửi dữ liệu theo lô đến Manager Social.
- Lưu nguồn và kết quả của từng đợt nhập. Nhập lại cùng bài hoặc bình luận không nhân bản dữ liệu. Trạng thái theo dõi, phân loại và ghi chú đã chỉnh trên hệ thống được bảo toàn.
- Dùng dữ liệu mẫu để kiểm thử hai luồng. Đồng bộ thật phụ thuộc vào hợp đồng và quyền đọc của API nguồn được chọn.

## Capabilities

### New Capabilities

- `social-post-management` — Danh sách, bộ lọc theo nhóm, theo dõi bài dùng chung, chi tiết bình luận và lịch sử tương tác.
- `social-author-profiles` — Hồ sơ tác giả có thể thiếu thông tin, xác định liên kết tác giả và xem bài viết, bình luận đã nhập.
- `social-source-settings` — Quản lý nền tảng, tài khoản kết nối và quyền sử dụng kết nối từ Electron.
- `social-data-import` — Chuẩn hóa CSV và lô API, nhận diện bản ghi, xử lý lỗi và đồng bộ qua Electron.

### Modified Capabilities

- `api-contract` — Bổ sung tài nguyên cho console và các endpoint Electron có xác thực riêng vào danh sách chuyển tiếp được phép.

## Impact

- **Web:** bổ sung sidebar hai cấp, trang danh sách, trang theo dõi, chi tiết bài, hồ sơ tác giả, cấu hình và nhập CSV.
- **API và D1:** thêm hợp đồng dữ liệu dùng chung, xác thực kết nối, endpoint nhập và truy vấn, migration hồ sơ và liên kết tác giả, cùng thông tin đối soát.
- **Electron:** thêm ứng dụng nhập dữ liệu theo yêu cầu với kết nối API nguồn được cấp quyền và gửi lô có thể thử lại.
- **Phạm vi MVP:** thiết lập Facebook để nhập dữ liệu hiện có, kiểm chứng kết nối qua dữ liệu mẫu và tích hợp nguồn thực khi đã xác nhận. Sức khỏe của một kết nối được hiển thị theo kết quả xác thực với nguồn. Số điện thoại và IP trong Sheet nằm ngoài dữ liệu nhập của bản đầu.
