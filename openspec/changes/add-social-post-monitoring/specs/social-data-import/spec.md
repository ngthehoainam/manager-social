# Nhập bài viết và bình luận

## Purpose

Đưa dữ liệu lịch sử từ CSV và dữ liệu mới từ Electron vào cùng mô hình bài viết, bình luận và tương tác có thể đối soát.

## ADDED Requirements

### Requirement: Xem trước và xác nhận nhập CSV

Web MUST cho phép người dùng có quyền tải CSV UTF-8 bài viết hoặc bình luận, nhận diện tiêu đề ở dòng 1 hoặc dòng 3, chọn nền tảng và xem kết quả kiểm tra trước khi xác nhận ghi.

#### Scenario: Xem trước tệp từ Google Sheets

- **WHEN** tệp có hai dòng mở đầu và hàng tiêu đề tiếng Việt ở dòng 3
- **THEN** web nhận diện loại dữ liệu, hiển thị số dòng mới, cập nhật, trùng, xung đột và lỗi cùng số dòng tương ứng, không ghi dữ liệu nghiệp vụ trong lúc xem trước

#### Scenario: Xác nhận các dòng hợp lệ

- **WHEN** người dùng xác nhận phiên xem trước tương ứng với tệp đã kiểm tra
- **THEN** hệ thống ghi các dòng đủ điều kiện, giữ các dòng lỗi hoặc xung đột trong báo cáo và báo kết quả theo từng dòng

#### Scenario: Thuộc tính nằm ngoài phạm vi nhập

- **WHEN** CSV có cột số điện thoại hoặc địa chỉ IP
- **THEN** các cột đó được bỏ qua và không được lưu trong dữ liệu nghiệp vụ hoặc báo cáo lỗi

### Requirement: Chuẩn hóa định danh, thời gian và số liệu

CSV và API MUST lưu định danh nền tảng dưới dạng chuỗi và nhận diện bài bằng nền tảng cùng ID nguồn, nhận diện bình luận bằng bài cha cùng ID nguồn. Hệ thống MUST phân biệt ngày, ngày giờ, thời điểm quan sát và chỉ số thiếu.

#### Scenario: Ngày và bộ đếm khác định dạng

- **WHEN** dòng CSV chỉ có ngày, có ngày giờ theo định dạng Việt Nam hoặc API gửi ngày giờ có múi giờ
- **THEN** hệ thống bảo toàn độ chính xác có sẵn và chuẩn hóa thời gian với múi giờ nguồn đã xác định
- **AND** chỉ số trống mang nghĩa chưa biết, còn giá trị 0 được giữ là 0

#### Scenario: Cùng ID bài nhưng khác số liệu chưa xác định thứ tự

- **WHEN** nhiều dòng cùng nền tảng và ID có số liệu khác nhau, không có thời điểm quan sát tin cậy để chọn bản mới hơn
- **THEN** hệ thống ghi xung đột và giữ dấu vết dòng nguồn để người vận hành đối soát

### Requirement: Gắn và kiểm tra quan hệ bình luận

Hệ thống MUST gắn bình luận vào đúng bài theo ID nguồn và lưu quan hệ cha hợp lệ trong cùng bài. Quan hệ tự trỏ MUST được xử lý theo bằng chứng từ định dạng nguồn hoặc đưa vào đối soát nếu còn mâu thuẫn.

#### Scenario: Bình luận cha trong cột bị tự trỏ

- **WHEN** dòng có ID cha bằng chính ID bình luận và định dạng liên kết nguồn chỉ rõ ID phản hồi cùng ID cha khác đã biết trong cùng bài
- **THEN** hệ thống gắn phản hồi vào bình luận cha xác minh được và ghi lại quy tắc đã dùng

#### Scenario: Bình luận cấp đầu

- **WHEN** định dạng nguồn xác nhận bình luận là cấp đầu
- **THEN** hệ thống lưu bình luận ở gốc cây

#### Scenario: Bài đích hoặc quan hệ cha chưa xác minh

- **WHEN** bài đích chưa được nhập hoặc dữ liệu cha mâu thuẫn chưa thể giải quyết
- **THEN** đợt nhập báo lỗi tham chiếu cho dòng đó để có thể sửa hoặc nhập lại sau

### Requirement: Chuẩn hóa thông tin tác giả từ đợt nhập

CSV và lô Electron MUST chuyển thông tin tác giả khả dụng vào quy trình liên kết hồ sơ theo nền tảng. Hệ thống MUST giữ dấu vết nguồn của ID, liên kết hồ sơ hoặc tên hiển thị đã nhận.

#### Scenario: Sheet cung cấp thông tin tác giả ở các cột khác nhau

- **WHEN** CSV có thông tin trong cột Chủ sở hữu đối với bài viết hoặc cột Tác giả và Link tác giả đối với bình luận
- **THEN** hệ thống phân biệt tên hiển thị và liên kết hồ sơ, rồi áp dụng quy tắc gắn hồ sơ dựa trên dấu hiệu định danh có thể đối chiếu

#### Scenario: Dòng thiếu định danh tác giả

- **WHEN** người nhập xác nhận một bài viết hoặc bình luận hợp lệ chỉ có tên tác giả hoặc không có thông tin tác giả
- **THEN** dòng được nhập với trạng thái chưa xác định liên kết tác giả và xuất hiện trong báo cáo để đối chiếu sau

### Requirement: Gửi lô từ Electron

Electron MUST dùng tài khoản kết nối được phép để đọc dữ liệu qua API nguồn đã cấu hình, chuyển đổi về hợp đồng chuẩn và gửi lô có mã định danh tới API Manager Social. Ứng dụng MUST hiển thị trạng thái đọc, gửi và kết quả nhập.

#### Scenario: Đồng bộ qua tài khoản kết nối

- **WHEN** người vận hành chạy đồng bộ cho kết nối hợp lệ và API nguồn trả dữ liệu được phép đọc
- **THEN** Electron gửi bài viết, bình luận và số liệu nhận được trong phạm vi nguồn cho phép và hiển thị kết quả của từng lô

#### Scenario: Gửi lại sau khi mất kết nối

- **WHEN** Electron gửi lại cùng nội dung và cùng mã lô sau khi không nhận được phản hồi
- **THEN** API trả lại kết quả lô tương ứng hoặc tiếp tục phần đang xử lý mà không tạo bản ghi hay lần quan sát trùng

#### Scenario: Mã lô trùng nhưng nội dung khác

- **WHEN** một mã lô đã dùng được gửi lại với nội dung khác
- **THEN** API báo xung đột và giữ kết quả của lô ban đầu

#### Scenario: API nguồn từ chối truy cập

- **WHEN** API nguồn báo thiếu quyền, hết hạn xác thực hoặc không cung cấp dữ liệu được yêu cầu
- **THEN** Electron báo trạng thái lỗi theo nguồn và không tạo dữ liệu thay thế

### Requirement: Đối soát và cập nhật an toàn

Hệ thống MUST ghi lịch sử đợt nhập theo nguồn, người dùng hoặc ứng dụng gửi, thời điểm và số dòng theo kết quả. Cập nhật từ nguồn MUST giữ trường nghiệp vụ do người dùng quản lý và bảo toàn quan sát tương tác hợp lệ.

#### Scenario: Nhập cùng một bài từ hai đường

- **WHEN** CSV và Electron gửi cùng bài có cùng nền tảng và ID nguồn
- **THEN** hệ thống chỉ giữ một bản ghi bài, giữ thiết lập theo dõi và dữ liệu người vận hành đã chỉnh, rồi áp dụng số liệu theo thời điểm quan sát đáng tin cậy
