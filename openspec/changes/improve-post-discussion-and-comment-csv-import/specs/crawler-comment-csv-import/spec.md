# Nhập bình luận từ CSV của crawler

## Purpose

Giúp quản trị viên đưa bình luận và phản hồi từ CSV crawler vào đúng bài viết, kiểm tra quan hệ khi nhập và đối soát từng dòng.

## ADDED Requirements

### Requirement: Nhận định dạng CSV bình luận của crawler

Hệ thống MUST nhận CSV UTF-8 có hoặc không có BOM, với tiêu đề ở dòng 1 hoặc 3. Cột bắt buộc là `ID bài viết`, `ID bình luận` và `Nội dung`. Hệ thống MUST đọc các cột cha, liên kết, tác giả, liên kết tác giả và ngày đăng khi có, giữ ID dưới dạng chuỗi và dung nạp các cột phụ của crawler.

#### Scenario: Đọc file mẫu

- **WHEN** quản trị viên chọn file có cấu trúc như `aaadccccccc.csv`
- **THEN** luồng nhập nhận đủ 48 dòng dữ liệu cho một bài, giữ nguyên ID, chữ tiếng Việt và ngày giờ theo múi giờ nguồn đã chọn
- **AND** các giá trị `[]` trong cột `Ảnh` hoặc `Video` và `false` trong cột `Nội dung có thể rút gọn` không gây lỗi

#### Scenario: Nội dung có dấu phẩy, dấu ngoặc kép hoặc xuống dòng

- **WHEN** CSV chứa các ký tự này trong ô được quote hợp lệ
- **THEN** nội dung vẫn thuộc đúng bình luận, đúng dòng nguồn và có thể đọc khi mở chi tiết bài

### Requirement: Kiểm tra đúng bài đích trước khi nhập

Quản trị viên MUST có thể mở nhập CSV từ chi tiết bài hoặc từ trang Nhập dữ liệu. Hệ thống MUST xác định bài đã tồn tại bằng nền tảng và `ID bài viết`, kiểm tra quyền và báo bài đích cùng kết quả từng dòng sau khi nhập.

#### Scenario: Chọn loại dữ liệu trên trang Nhập CSV

- **WHEN** quản trị viên mở trang Nhập CSV
- **THEN** biểu mẫu có nền tảng, loại dữ liệu `Bài đăng` hoặc `Comment`, múi giờ nguồn và tệp CSV, không có trường chọn nhóm
- **AND** khi chọn `Comment`, biểu mẫu yêu cầu ID của bài đăng đã có, nhận ID trên URL chi tiết hoặc ID tại nguồn; API kiểm tra ID, nền tảng và ID bài trong CSV trước khi ghi
- **AND** nếu loại CSV không khớp lựa chọn, hệ thống báo lỗi và không ghi dữ liệu

#### Scenario: Nhập từ chi tiết một bài

- **WHEN** quản trị viên chọn Nhập bình luận CSV trên chi tiết bài và file chứa dòng thuộc bài khác hoặc là CSV bài viết
- **THEN** hệ thống giữ bài hiện tại làm đích, báo rõ dòng sai bài hoặc báo sai loại file, và chỉ nhập dòng bình luận hợp lệ của bài hiện tại

#### Scenario: Bài nguồn chưa có trong hệ thống

- **WHEN** file được nhập nhưng bài mang ID tương ứng chưa có trên nền tảng đã chọn
- **THEN** hệ thống báo thiếu bài đích tại các dòng liên quan và hướng dẫn nhập bài trước rồi thử lại
- **AND** không có bình luận nào được ghi cho bài đó

### Requirement: Đối chiếu cha và phản hồi trong toàn bộ file

Kết quả nhập MUST dựa trên các bình luận hợp lệ cùng bài đã tồn tại hoặc có mặt ở bất kỳ vị trí nào trong file. Khi ID cha tự trỏ, hệ thống MUST dùng liên kết nguồn hợp lệ để xác định bình luận gốc hoặc cha thực của phản hồi. Hệ thống MUST báo rõ lỗi khi không thể xác minh quan hệ.

#### Scenario: Dòng crawler tự trỏ

- **WHEN** `ID bình luận cha` bằng `ID bình luận`
- **THEN** liên kết có `comment_id` trùng ID dòng và không có `reply_comment_id` được xác định là gốc
- **AND** nếu `reply_comment_id` trùng ID dòng và `comment_id` xác định cha khác có thật trong cùng bài, dòng được xếp dưới cha đó

#### Scenario: Cha và con nằm ở các phần khác nhau của file

- **WHEN** phản hồi xuất hiện trước cha hoặc hai dòng được gửi qua hai phần tải lên riêng
- **THEN** đợt nhập hoàn chỉnh nhận cả hai nếu hợp lệ và kết quả nhập gắn phản hồi vào đúng cha

#### Scenario: Quan hệ không hợp lệ

- **WHEN** cha bị thiếu, thuộc bài khác, tạo chu trình, có dòng cha bị loại hoặc cột cha mâu thuẫn với liên kết có thể xác minh
- **THEN** kết quả nhập nêu lý do ở dòng liên quan, không gắn phản hồi thành gốc và vẫn nhập các nhánh hợp lệ khác

### Requirement: Nhập trực tiếp và đối soát kết quả

Hệ thống MUST bắt đầu kiểm tra và ghi bình luận khi người có quyền gửi file một lần. Kết quả MUST giữ số dòng nguồn và phân biệt thêm mới, cập nhật, trùng, xung đột và lỗi. Nhận dạng duy nhất MUST dựa trên bài đích và ID bình luận nguồn.

#### Scenario: Nhập file mẫu vào bài đã tồn tại

- **WHEN** quản trị viên gửi file `aaadccccccc.csv` cho bài đích chưa có các bình luận này
- **THEN** trang chi tiết mở được đủ 48 bình luận, gồm 10 gốc và 38 phản hồi gắn đúng cha, và báo cáo có 48 dòng thêm mới

#### Scenario: Nhập lại file không đổi

- **WHEN** người dùng tải lại cùng CSV không thay đổi
- **THEN** lượt nhập mới báo các dòng đã trùng, và số bình luận cùng quan hệ cha con không đổi

#### Scenario: Quan hệ thay đổi trong lúc nhập

- **WHEN** điều kiện về bài đích hoặc bình luận cha thay đổi trong lúc xử lý file
- **THEN** hệ thống kiểm tra lại trước khi ghi từng dòng và báo lỗi hoặc xung đột đối với các dòng không còn hợp lệ
