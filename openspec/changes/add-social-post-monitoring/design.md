# Thiết kế quản lý và theo dõi bài viết

## Context

Manager Social dùng Next.js cho console, Hono cho API và Cloudflare D1 để lưu trữ. Web Worker gọi API Worker qua service binding nội bộ. API hiện dùng phiên web kết hợp kiểm tra `Origin` và giới hạn body 64 KiB. [Hợp đồng API hiện tại](../../specs/api-contract/spec.md)

Bộ dữ liệu chuyển đổi có hai tab bài và một tab bình luận. Đối soát ban đầu tìm thấy 217 dòng bài với 216 ID bài duy nhất và 48 bình luận. Một ID bài có hai bản ghi khác số liệu. Có 16 bình luận tự trỏ ở cột cha, trong đó 6 dòng có liên kết xác nhận được cha khác. Dữ liệu thật dùng để đối soát trong môi trường được phép. Test trong repo dùng fixture giả lập các trường hợp này.

## Goals / Non-Goals

Phạm vi thiết kế gồm console quản lý bài viết, hai đường nhập với chung mô hình dữ liệu, quản lý kết nối đọc nguồn và đối soát kết quả theo đợt. Lần đồng bộ đầu tiên do người vận hành khởi chạy từ Electron. Bản đầu dùng API nguồn thử nghiệm để kiểm chứng luồng từ đầu đến cuối và tích hợp nhà cung cấp thật sau khi xác nhận hợp đồng và quyền đọc.

## Decisions

### 1. Tách dữ liệu nguồn, trạng thái theo dõi và lịch sử quan sát

| Dữ liệu           | Cấu trúc đề xuất                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nền tảng và nhóm  | Mã nền tảng duy nhất. Nhóm thuộc nền tảng, đối chiếu bằng ID nguồn hoặc ánh xạ được người nhập xác nhận khi CSV chỉ có tên.                                                                                      |
| Bài viết          | ID nội bộ và khóa duy nhất `(platform_id, external_post_id)`. Lưu nhóm, link gốc, nội dung, ngày đăng và độ chính xác của ngày. Lưu riêng các trường do người dùng quản lý gồm `is_follow`, danh mục và ghi chú. |
| Bình luận         | Khóa duy nhất `(post_id, external_comment_id)`, bình luận cha có thể rỗng và cha phải thuộc cùng bài.                                                                                                            |
| Tương tác         | Bản ghi quan sát theo bài gồm thời điểm quan sát và các chỉ số có thể rỗng. Chọn dữ liệu mới nhất theo thời điểm quan sát cho từng chỉ số. Thời điểm nhập được lưu riêng để truy vết.                            |
| Tài khoản kết nối | Nền tảng, loại bộ kết nối, tên hiển thị, phạm vi đọc, trạng thái và tham chiếu bí mật. ID tài khoản kết nối có thể được ghi cùng dữ liệu nhập để truy vết.                                                       |
| Đợt nhập          | Nguồn CSV hoặc Electron, định danh người dùng hoặc ứng dụng gửi, trạng thái, mã lô, thống kê và kết quả từng dòng.                                                                                               |

Dùng khóa của nền tảng để gộp bản ghi giữa nhiều file và lượt đồng bộ. Dùng lịch sử quan sát để so sánh số liệu qua thời gian. Giá trị thiếu từ một lần cập nhật không xóa giá trị đã biết. Khi chuyển CSV, ngày không có giờ vẫn là ngày. Giờ địa phương dùng múi giờ nguồn của Sheet, các giá trị có offset được chuẩn hóa theo UTC.

Hồ sơ tác giả thuộc một nền tảng và có ID nội bộ. Tên hiển thị, ID nguồn, liên kết hồ sơ và ghi chú có thể rỗng. Bài viết và bình luận lưu liên kết tùy chọn đến hồ sơ, cùng dữ liệu tác giả nhận được từ nguồn. Đối chiếu ID nguồn trong không gian định danh do bộ kết nối xác nhận. Liên kết hồ sơ chuẩn hóa được dùng khi đủ căn cứ từ nguồn và không mâu thuẫn với ID. Tên hiển thị trùng chỉ là thông tin để người vận hành đối chiếu. Các thao tác xác nhận hoặc sửa liên kết lưu người thao tác, thời điểm và căn cứ.

### 2. Một quy trình ghi dữ liệu cho CSV và Electron

1. **CSV:** đọc UTF-8, nhận dạng tiêu đề, xử lý dấu phẩy, dấu nháy và xuống dòng trong nội dung. Gửi từng phần dữ liệu qua bước xem trước với giới hạn theo byte. Server xác thực, chuẩn hóa, lưu bản xem trước đã lọc trường được phép và trả lỗi theo số dòng.
2. **Xác nhận CSV:** server ghi từ đúng phiên xem trước và kiểm tra lại xung đột nếu dữ liệu đích đã thay đổi. Bản xem trước hết hạn có thể tạo lại từ file nguồn. Ưu tiên nhập các lô bài viết trước lô bình luận.
3. **Electron:** nhận bài và bình luận từ API nguồn, gửi JSON chuẩn theo lô có khóa cố định đến `POST /api/v1/desktop/import-batches`. Khi mất mạng, lần thử lại dùng đúng nội dung và khóa lô để nhận kết quả đã ghi hoặc tiếp tục lô đang xử lý.
4. **Ghi và đối soát:** dùng khóa duy nhất và các batch D1 để tránh nhân bản khi gửi lặp hoặc gửi đồng thời. Báo cáo phân biệt dòng tạo mới, cập nhật, trùng, xung đột và lỗi. Dòng xung đột không xác định được thứ tự để người vận hành đối soát trước khi nhập lại.

Hai đường nhập dùng cùng quy tắc liên kết tác giả. Nếu chỉ có tên hoặc thiếu thông tin, lưu nội dung cùng trạng thái chưa liên kết để đối chiếu sau. Phiên nhập mới bảo toàn liên kết đã xác nhận khi thông tin nguồn thiếu hoặc mâu thuẫn, đồng thời báo xung đột khi có căn cứ trái ngược.

### 3. Quyền đọc nguồn và quyền nhập dữ liệu

- `super_admin` có phiên hợp lệ quản lý danh mục nền tảng, tài khoản kết nối, CSV, bài viết và hồ sơ tác giả trong MVP. Dùng cơ chế phân quyền hiện có để áp dụng nhất quán trên trang và API.
- Cấu hình kết nối lưu bí mật dưới dạng mã hóa phía server, với khóa mã hóa thuộc môi trường Worker. Chỉ hiển thị trạng thái và tên tham chiếu trong console.
- Electron được cấp thông tin xác thực riêng của Manager Social với quyền đọc kết nối và quyền nhập trong phạm vi được cấp. Endpoint `POST /api/v1/desktop/connections/:id/access` kiểm tra quyền trước khi cấp token nguồn ngắn hạn nếu nguồn hỗ trợ. Khi thu hồi kết nối, API chặn cấp quyền mới và dùng cơ chế thu hồi của nhà cung cấp nếu có.
- Tiến trình chính của Electron thực hiện gọi API. Giao diện desktop chỉ nhận trạng thái và kết quả đã lọc. Địa chỉ API nguồn được giới hạn theo cấu hình của bộ kết nối đã được xác nhận.
- Web Worker chuyển tiếp các tài nguyên console cho phép và hai đường dẫn Electron cụ thể. Các thao tác web tiếp tục dùng phiên và kiểm tra `Origin`. Hai endpoint Electron dùng xác thực bearer theo phạm vi và giữ giới hạn body 64 KiB.

### 4. Điều hướng và bộ lọc

Thêm **Danh sách bài viết**, **Theo dõi bài đăng** và **Hồ sơ tác giả** dưới **Quản lý bài viết**. Tái sử dụng dữ liệu điều hướng cho sidebar, menu di động và tiêu đề trang. Đặt bộ lọc bài viết trong query string để tải lại hoặc chia sẻ đường dẫn vẫn giữ điều kiện lọc. Màn hình theo dõi dùng cùng dịch vụ truy vấn theo nhóm với điều kiện bắt buộc `is_follow = true`. Màn hình chi tiết hiển thị đồng thời số bình luận tại nguồn và số đã nhập.

Hồ sơ tác giả truy vấn bài viết và bình luận theo liên kết trong D1, với hai danh sách phân trang. Nội dung mới xuất hiện khi các đợt nhập hiện có ghi nhận thêm liên kết. Từ chi tiết bài hoặc bình luận đã liên kết, người vận hành có thể chuyển sang hồ sơ tác giả.

## Risks / Trade-offs

- **Bản ghi CSV mâu thuẫn.** Báo rõ số dòng và giữ tham chiếu đến lần nhập, tránh tự chọn số liệu mới nhất theo thứ tự trong file.
- **Nguồn chỉ trả một phần dữ liệu.** Báo phạm vi và trạng thái của lần chạy. Bài đã nhập và lịch sử tại Manager Social vẫn phục vụ việc xem và đối soát.
- **Giới hạn kích thước yêu cầu.** Tách lô theo byte trước khi gửi và dùng quy tắc thử lại có khóa. Các lô lớn gồm nhiều yêu cầu nhỏ với trạng thái đối soát chung.
- **Thông tin nguồn hết hạn hoặc bị thu hồi.** Giữ trạng thái kết nối có thể chẩn đoán bằng mã lỗi đã lọc. Quyền từ nhà cung cấp được xác minh trước khi bật đồng bộ thật.

## Migration Plan

1. Áp dụng migration bổ sung trên D1 local và kiểm tra các luồng tài khoản hiện có.
2. Chạy ứng dụng web, API, CSV và Electron với dữ liệu thử, đối chiếu số dòng, khóa chống trùng và cây bình luận.
3. Nhập thử bản sao có quyền sử dụng của từng tab theo thứ tự bài trước, bình luận sau. Đối chiếu 216 ID bài và 48 bình luận trong dữ liệu nguồn, xử lý xung đột trước khi công bố dữ liệu.
4. Áp dụng migration và deploy API cùng web theo quy trình Cloudflare, rồi bật tài khoản kết nối đã được xác nhận và chạy lô nhỏ quan sát kết quả.
5. Khi cần rollback, dừng nhập và kết nối Electron, khôi phục bản ứng dụng trước và giữ các bảng mới để đối soát.
