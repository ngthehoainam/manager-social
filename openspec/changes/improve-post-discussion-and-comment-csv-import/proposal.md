# Giao diện bài viết, luồng bình luận và nhập CSV từ crawler

## Why

Người vận hành cần đọc nội dung bài và theo dõi các cuộc trao đổi ngay trong Manager Social. File `aaadccccccc.csv` từ crawler chứa cả bình luận gốc lẫn phản hồi. Luồng nhập hiện có yêu cầu xem trước và xác nhận riêng, trong khi người dùng muốn tải file một lần và nhận kết quả nhập ngay.

## What Changes

- Làm mới danh sách và chi tiết bài viết theo cách đọc của news feed. Dùng thẻ bài, tác giả, thời gian, nội dung, số liệu và khu vực thảo luận, theo nhận diện Manager Social.
- Hiển thị bình luận gốc và phản hồi theo nhánh tại trang chi tiết. Phân biệt tổng bình luận báo từ nguồn với số bản ghi đã nhập.
- Thêm lối nhập CSV bình luận từ chi tiết bài và tiếp tục hỗ trợ nhập từ trang Nhập dữ liệu. Tại chi tiết bài, xác định sẵn đích nhập và báo lỗi dòng thuộc bài khác.
- Kiểm tra quan hệ cha con trong cả file khi nhập, ghi cha trước con, báo kết quả theo dòng và tránh tạo bản ghi trùng khi nhập lại. Giao diện không yêu cầu bước xem trước hoặc xác nhận lần hai.

## Capabilities

### New Capabilities

- `social-post-discussion` quy định trải nghiệm duyệt bài và đọc toàn bộ nhánh thảo luận đã nhập.
- `crawler-comment-csv-import` quy định nhập bình luận và phản hồi từ CSV crawler, gồm xác định bài đích, nhập trực tiếp và báo cáo kết quả.

### Modified Capabilities

## Impact

Thay đổi nằm trong `web`, trình phân tích CSV trong `packages/shared` và luồng nhập trực tiếp của API Social. Hai capability bổ sung các hành vi cụ thể cho nền quản lý bài viết và nhập dữ liệu của `add-social-post-monitoring`. Giao diện dùng các thành phần và token Manager Social của khung console đang triển khai. File mẫu chỉ dùng để đối chiếu định dạng và kết quả nghiệm thu.
