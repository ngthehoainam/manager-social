# Thiết kế quản lý nhóm và danh mục cho hồ sơ tác giả và bài viết

## Context

`social_groups` đã có khóa định danh `(platform_id, external_id)` và bài viết tham chiếu nhóm theo cặp `(group_id, platform_id)`. Luồng nhập tra nhóm theo nền tảng và ID nguồn. Bộ lọc bài viết đọc mảng từ `GET /api/v1/social/groups`. Danh mục bài viết hiện lưu dưới dạng `social_posts.category` và có thể cập nhật bằng `PATCH /api/v1/social/posts/:id`.

## Goals / Non-Goals

- Giữ nguyên định danh nhóm và hợp đồng đọc dữ liệu mà bộ lọc đang dùng.
- Dùng ID ổn định để hiển thị tên nhóm và danh mục hiện tại trên hồ sơ tác giả và bài viết.
- Duy trì liên kết phân loại độc lập cho từng hồ sơ và bài. Quyền truy cập Social tiếp tục theo vai trò và trạng thái phiên hiện hành.

## Decisions

- **Nhóm**. Dùng bảng và chỉ mục hiện có. Khi tạo, nhận `platformId`, `name` dài từ 1 đến 500 ký tự sau khi bỏ khoảng trắng hai đầu và `externalId` tùy chọn theo độ dài của hợp đồng Social. Giữ nền tảng và ID nguồn cố định sau khi tạo để lượt nhập sau tiếp tục tìm được đúng nhóm. Tên nhóm có thể trùng vì ID nguồn mới là khóa đối chiếu. Giữ kiểu phản hồi của `GET /groups` và query `platformId`.
- **Liên kết nhóm**. Dùng `social_posts.group_id` hiện có và bổ sung khóa ngoại tổng hợp `(group_id, platform_id)` có thể để trống cho hồ sơ tác giả. Khi quản trị viên lưu `groupId` trên bài viết, ghi nhận lựa chọn thủ công, kể cả khi bỏ gán, để các lần nhập sau giữ được lựa chọn đó. Các bài chưa có thao tác thủ công tiếp tục theo quy tắc nhập hiện tại. Trên CSV bài viết, truyền ID nhóm đã chọn bằng tham số `groupId` sẵn có của parser. Desktop tiếp tục tra theo ID nguồn.
- **Danh mục**. Thêm bảng `social_categories` gồm ID và tên duy nhất, cùng cột `social_posts.category_id` cho phép `NULL`, có khóa ngoại và chỉ mục. Ưu tiên ID để liên kết và đọc tên hiện tại. Chọn so sánh chính xác sau khi bỏ khoảng trắng hai đầu để dữ liệu cũ khác chữ hoa, chữ thường hoặc dấu tiếng Việt vẫn có tên riêng. Giữ cột văn bản trong giai đoạn chuyển đổi và cập nhật cùng liên kết khi gán, bỏ gán hoặc đổi tên để giữ dữ liệu cho phiên bản API trước.
- **Danh mục của hồ sơ**. Thêm `social_authors.category_id` có thể để trống, tham chiếu cùng bảng danh mục. Dữ liệu tác giả nhập tự động và thao tác liên kết tác giả với bài viết giữ các giá trị phân loại đã lưu.
- **API**. Dùng `GET` và `POST` trên `/groups` và `/categories`, `PATCH /:id` để sửa tên và `POST /:id/delete` để xóa dưới từng tài nguyên. Dùng phương thức đã được proxy web hỗ trợ, cùng mẫu action route với các thao tác Social hiện có. Áp dụng middleware Social và hợp đồng lỗi API hiện hành. Dùng mã lỗi phân biệt trùng, đang được sử dụng và ID không tồn tại để web hiển thị đúng thông báo.
- **API phân loại**. Nhận `groupId` và `categoryId` dạng ID hoặc `null` ở API cập nhật hồ sơ và bài viết. Danh sách áp dụng đồng thời bộ lọc `groupId`, `categoryId` và các điều kiện hiện có cho cả bản ghi lẫn tổng phân trang. Luồng xuất bài dùng chung bộ lọc với danh sách.
- **Ghi nhất quán**. Bảo vệ xóa bằng kiểm tra tham chiếu từ cả hồ sơ và bài viết tại thời điểm ghi, cùng khóa ngoại. Chỉ cập nhật trường được gửi để các yêu cầu đồng thời về theo dõi, ghi chú và phân loại giữ được thay đổi của nhau. Tìm hoặc tạo danh mục theo chuỗi cũ và gán trong cùng đơn vị ghi D1. Dùng ràng buộc duy nhất để xử lý các lần tạo trùng tên đồng thời.
- **Web**. Thêm `/{locale}/settings/groups` và `/{locale}/settings/categories` theo mẫu cài đặt nền tảng. Dùng cấu hình điều hướng chung, kiểm tra quyền phía trang, bản dịch tiếng Việt và form hiện có. Chi tiết hồ sơ và bài viết lấy nhóm cùng nền tảng, còn danh mục dùng chung. Danh sách giữ bộ lọc khi phân trang. Làm mới dữ liệu sau khi ghi thành công và giữ dữ liệu biểu mẫu khi API từ chối.

## Risks / Trade-offs

- Lượt nhập mang ID nguồn có thể tạo lại nhóm chưa có bài viết đã xóa. Giữ quy tắc nhập hiện hành và nêu hành vi này trong hộp xác nhận của nhóm có ID nguồn.
- Client cũ có thể tạo danh mục khi gửi tên mới qua API bài viết. Dùng cùng quy tắc chuẩn hóa và ràng buộc duy nhất với màn quản lý.
- Khi rollback sang API cũ, luồng nhập cũ có thể cập nhật nhóm bài theo nguồn. Hướng dẫn rollback cần ghi rõ giới hạn này và cách xác minh dữ liệu nhóm đã gán thủ công trước khi chạy lại các luồng nhập.
- Các change về giao diện và thảo luận bài viết cũng có thể sửa điều hướng hoặc chi tiết bài. Tích hợp vào các thành phần đang có ở thời điểm apply và kiểm tra lại thao tác theo dõi, bình luận và điều hướng.

## Migration Plan

1. Thêm schema D1 và backfill danh mục bài viết. Dùng cùng tập ký tự trắng với `String.prototype.trim()` trong API và backfill, gồm tab, xuống dòng và khoảng trắng không ngắt. Hồ sơ tác giả hiện có bắt đầu với nhóm và danh mục để trống. Kiểm tra giữ nguyên bài viết, bình luận và liên kết tác giả.
2. Trước khi chuyển API, tạm dừng các luồng ghi dùng schema cũ và đợi yêu cầu đang chạy hoàn tất. Áp dụng migration, đối soát lại giá trị văn bản với liên kết ID, kiểm tra kết quả rồi kích hoạt API mới và mở lại ghi. Triển khai web sau API.
3. Khi rollback ứng dụng, giữ schema bổ sung và dùng giá trị văn bản đã đồng bộ. Khi triển khai lại, áp dụng cùng quy trình tạm dừng ghi và dùng cột văn bản để đối soát cả trường hợp tên đổi hoặc danh mục được bỏ gán qua API cũ.
