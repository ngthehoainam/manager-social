# Triển khai dữ liệu nhóm và danh mục

Trước khi triển khai API mới, tạm dừng các luồng ghi vào Social gồm nhập CSV, nhập desktop và thao tác sửa bài. Đợi các yêu cầu đang chạy kết thúc, sao lưu D1 và áp dụng migration `0004_social_classification.sql` bằng lệnh migration của API. Sau đó kiểm tra số bài có danh mục văn bản hợp lệ nhưng thiếu `category_id` và kiểm tra khóa ngoại.

```sql
SELECT count(*) FROM social_posts
WHERE category IS NOT NULL AND trim(category) <> '' AND category_id IS NULL;
PRAGMA foreign_key_check;
```

Hai truy vấn phải trả lần lượt `0` và tập rỗng. Với dữ liệu có khoảng trắng Unicode, đối chiếu từng trường hợp bằng quy tắc `String.prototype.trim()` như migration. Triển khai API rồi web trước khi mở lại luồng ghi. Kiểm tra một bài có danh mục cũ, một hồ sơ tác giả và một bài mới qua API.

Khi rollback ứng dụng, giữ nguyên schema và dùng cột `social_posts.category` đã được đồng bộ. Trước khi triển khai lại API mới, tạm dừng ghi, đối soát cột văn bản với `category_id` rồi chạy cập nhật liên kết dựa trên giá trị văn bản do API cũ lưu. API cũ có thể cập nhật nhóm bài theo dữ liệu nguồn khi nhập lại, vì vậy kiểm tra các bài được gán nhóm thủ công trước khi chạy lại luồng nhập.
