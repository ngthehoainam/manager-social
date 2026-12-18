# Thiết kế thẻ bài viết, thảo luận và nhập CSV

## Context

`PostsList` phục vụ Bài viết và Đã theo dõi với bộ lọc URL cùng thao tác theo dõi hiện có. Trang `posts/[id]` lấy bài, lịch sử và bình luận đã sắp thứ tự từ API chi tiết. Nó dựng cây bằng cách quét danh sách từ gốc `parent_comment_id = null`, nên có thể bỏ sót bản ghi cũ có quan hệ hỏng.

`parseSocialCsv` đã đọc các cột chính của crawler và giữ ID dạng chuỗi. `commentParent` đã diễn giải trường hợp cột cha tự trỏ qua URL. Vướng mắc chính nằm trong `createPreview`: nó gọi `reviewEntry` theo từng dòng, trong khi hàm đó chỉ nhìn các cha đã lưu. `confirmPreview` đọc theo số dòng và có thể ghi cha trước con nếu file đã sắp đúng, nhưng thứ tự đó không được bảo đảm. Web hiện chia file thành nhiều phần tải lên độc lập để đáp ứng giới hạn 100 dòng và 64 KiB của từng yêu cầu.

## Goals / Non-Goals

Trải nghiệm đọc được lấy cảm hứng từ feed Facebook, dùng logo, token và thành phần Manager Social. Phạm vi giao diện gồm bài, thảo luận, theo dõi và nhập CSV phục vụ quản trị. Liên kết nguồn giúp mở bài hoặc bình luận trên nền tảng gốc. Cột ảnh và video của file mẫu được chấp nhận ở bước đọc CSV. Tính năng hiển thị hoặc tải tài nguyên media nằm ngoài thay đổi này.

## Decisions

### Thẻ bài và cây bình luận

- Dùng cùng khối tác giả, nhóm, ngày và nội dung cho hai danh sách và trang chi tiết. Giữ bộ lọc, phân trang, theo dõi và xuất danh sách tại vị trí tương ứng. Lối vào thảo luận dẫn đến `posts/[id]#comments`. Chi tiết đặt bình luận sau nội dung và số liệu, rồi đến lịch sử tương tác.
- Dùng avatar chữ từ tên có sẵn, khối nội dung có xuống dòng và thụt lề vừa đủ để nhận ra phản hồi trên mobile. Tên tác giả đã liên kết mở hồ sơ trong Manager Social. Ngày của bản ghi chỉ có ngày giữ theo lịch nguồn. Bản ghi có thời điểm hiển thị theo múi giờ giao diện. Liên kết nguồn chỉ mở khi có URL web hợp lệ.
- Dùng dữ liệu API chi tiết làm nguồn ban đầu. Lập chỉ mục `id` và `parent_comment_id` một lần, giữ thứ tự gốc theo ngày đăng, ngày tạo và ID mà API đã cung cấp. Hiện một nhóm bình luận gốc và phản hồi đầu tiên của mỗi nhánh, rồi cho mở thêm. Các bản ghi mất cha hoặc thuộc chu trình được gom vào phần riêng và hiện duy nhất một lần.

### Ánh xạ mẫu crawler

File cục bộ `aaadccccccc.csv` có UTF-8 BOM, tiêu đề ở dòng 1, 14 cột và 48 dòng dữ liệu cho một bài nguồn. URL xác nhận 10 gốc và 38 phản hồi, trong đó 10 gốc và 6 phản hồi có cột cha tự trỏ. Cả 38 phản hồi đều có cha trong file. Giá trị ngày đăng có dạng `DD/MM/YYYY HH:mm:ss`. File có một dòng thiếu liên kết tác giả.

| Cột CSV                                                                            | Cách dùng                                                                                                                      |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `ID bài viết`, `ID bình luận`, `ID bình luận cha`                                  | Giữ nguyên chuỗi. Tìm bài theo nền tảng đã chọn và ID bài. Đối chiếu cha trong phạm vi bài đó.                                 |
| `Link`, `Tác giả`, `Link tác giả`                                                  | Liên kết nguồn và dữ liệu định danh tác giả. Tái dùng quy tắc liên kết hồ sơ và cho phép thiếu URL tác giả.                    |
| `Nội dung`, `Ngày đăng`                                                            | Nội dung và ngày đăng từ crawler. Dùng múi giờ nguồn do quản trị viên chọn khi chuẩn hóa thời điểm.                            |
| `STT`, `Nhãn thời gian`, `Ảnh`, `Video`, `Nội dung có thể rút gọn`, `Thu thập lúc` | Dung nạp cột phụ. Dùng số dòng CSV thật để đối soát. Không lấy nhãn thời gian tương đối hoặc thời điểm thu thập làm ngày đăng. |

### Nhập trực tiếp cả file

- Giao diện đọc CSV và gửi từng phần theo giới hạn API. Nút gửi file bắt đầu nhập ngay. Giao diện hiển thị tiến độ và kết quả theo dòng khi hoàn tất, không có màn hình xem trước hoặc nút xác nhận lần hai. Từ chi tiết bài, ID bài đích được khóa phía server.
- API nhận các phần vào cùng một đợt của người tải, giữ số dòng nguồn và chỉ bắt đầu ghi sau khi đủ phần. Dùng số thứ tự phần và thời hạn đợt để phát hiện phần thiếu hoặc gửi lại. Hợp đồng nhập bài viết và Electron hiện có tiếp tục hoạt động.
- Sau khi có toàn bộ file, lập chỉ mục theo bài và ID bình luận trong đợt cùng dữ liệu đã lưu. URL có `comment_id` và `reply_comment_id` là bằng chứng khi khớp ID dòng. Phân loại thiếu cha, cha sai bài, chu trình hoặc dòng cha lỗi. Ghi các nhánh hợp lệ theo thứ tự cha trước con và trả báo cáo theo dòng CSV.
- Khóa duy nhất của `social_comments` và kết quả theo dòng bảo đảm nhập lại an toàn. Một quan hệ cha đã xác minh mà dữ liệu mới mâu thuẫn được đưa vào đối soát. Khi xong, trang tải lại khu vực bình luận hoặc dẫn người dùng tới bài đích.

## Risks / Trade-offs

- **Xác định cha sai do cột tự trỏ.** Dùng ID và query của URL nguồn, giới hạn tra cứu trong cùng bài và giữ quy tắc đã dùng trong `parent_rule`. Không cần gọi mạng để phân tích URL.
- **Đợt nhập gián đoạn.** Chỉ bắt đầu ghi khi nhận đủ các phần. Mỗi phần có thể gửi lại với cùng nội dung. Đợt nhập đọc trạng thái đã ghi và tiếp tục theo kết quả từng dòng.
- **Danh sách thảo luận dài.** Dựng chỉ mục một lần và chỉ render các nhánh đang hiển thị. Đường dẫn tới khu vực bình luận luôn hoạt động và không đặt giới hạn số bình luận người dùng được đọc.
- **Dữ liệu mẫu có nội dung và danh tính thật.** Dùng file cục bộ để kiểm chứng số lượng. Fixture trong repo dùng ID và nội dung tổng hợp có cùng cấu trúc, gồm trường hợp cha cùng file, tự trỏ, chia phần và lỗi tham chiếu.

## Migration Plan

Triển khai API staging mới trước UI dùng API đó. Giữ cặp khóa bài và ID bình luận của dữ liệu đang có. Nếu cần migration cho trạng thái staging, thêm dữ liệu quản lý đợt nhập theo cách tương thích với các đợt CSV và Electron trước đây. Nghiệm thu với bài đích đã được tạo trên môi trường local, rồi gửi CSV hai lần để kiểm tra dữ liệu và kết quả trùng.
