# Giao diện theo template Horizon UI

## ADDED Requirements

### Requirement: Giao diện theo template với màu xanh coban

Web MUST dùng bề mặt zinc sáng và tối, màu chủ đạo xanh coban, chữ tương phản rõ, cùng lựa chọn theme nhất quán giữa console và trang xác thực. Lựa chọn mặc định MUST là sáng và các trạng thái tương tác vẫn cần focus dễ nhìn.

#### Scenario: Xem điều hướng và nội dung

- **WHEN** người dùng mở một trang console ở theme sáng
- **THEN** nền và thẻ màu trắng hoặc zinc rất nhạt, viền zinc nhạt, chữ chính zinc đậm và mục điều hướng đang chọn dùng xanh coban với chữ trắng
- **AND** thanh đầu dùng nền sáng có độ trong và viền hoặc bóng nhẹ để dễ đọc khi cuộn

#### Scenario: Đổi sang theme tối

- **WHEN** người dùng chọn theme tối rồi chuyển trang hoặc tải lại
- **THEN** console và trang xác thực có nền zinc đậm, bề mặt thẻ tối, chữ sáng và mục điều hướng đang chọn dùng điểm nhấn xanh sáng với chữ tối
- **AND** lựa chọn sáng hoặc tối được áp dụng đồng nhất cho input, bảng, hộp thoại, thông báo và biểu đồ

#### Scenario: Giữ màu trạng thái có ý nghĩa

- **WHEN** giao diện hiển thị badge, cảnh báo, lỗi biểu mẫu hoặc thông báo
- **THEN** màu phản hồi có nhãn hoặc ký hiệu phù hợp và vẫn phân biệt được trong theme sáng và tối

## ADDED Requirements

### Requirement: Khung console theo template

Console MUST hiển thị sidebar dạng thẻ có logo, điều hướng theo quyền và khối hồ sơ. Thanh đầu MUST hiển thị ngữ cảnh trang và các điều khiển hiện có cho tài khoản, cùng nút đổi theme có tên truy cập.

#### Scenario: Xem và cuộn console trên desktop

- **WHEN** người dùng xem ở chiều rộng 1280 CSS px trở lên và cuộn một trang dài
- **THEN** sidebar có viền, bo góc và khoảng cách với mép viewport, còn thanh đầu nổi nằm thẳng hàng với cột nội dung
- **AND** logo, điều hướng và thanh đầu vẫn truy cập được, thanh đầu không che phần tử nhận focus hoặc tiêu đề khi cuộn đến

#### Scenario: Dùng menu trên màn hình hẹp

- **WHEN** người dùng dưới 1280 CSS px mở điều hướng từ thanh đầu
- **THEN** menu phủ hiện cùng logo, nhóm điều hướng và khối hồ sơ theo đúng quyền
- **AND** menu đóng sau khi chọn trang hoặc nhấn Escape, focus trở về nút mở khi đóng bằng Escape

### Requirement: Bố cục trang xác thực theo template

Trang đăng nhập và đổi mật khẩu bắt buộc MUST dùng cột biểu mẫu gọn và vùng nhận diện nền xanh coban ở cạnh phải trên desktop. Màn hình hẹp MUST hiển thị logo Manager Social, điều khiển đổi theme và biểu mẫu trong một cột.

#### Scenario: Gửi biểu mẫu ở màn hình hẹp

- **WHEN** người dùng thao tác ở 320 CSS px và gửi biểu mẫu
- **THEN** các trường, nút gửi, thông báo đang xử lý và lỗi vẫn đọc và thao tác được mà không cuộn ngang toàn trang
- **AND** đăng nhập hoặc đổi mật khẩu thành công đi theo điều hướng của luồng hiện có
