# Spec Delta

## Purpose

Thiết lập nhận diện Manager Social và chuẩn hiển thị nhất quán, dễ sử dụng cho console web và các trang xác thực.

## ADDED Requirements

### Requirement: Nhận diện Manager Social trên web

Web MUST hiển thị nhận diện Manager Social trên điều hướng và trang xác thực, đồng thời giữ cụm mô tả tiếng Việt hiện có. Bộ nhận diện MUST cung cấp logo chính xanh, logo trắng, biểu tượng riêng, logo ngang có tên và biểu tượng ứng dụng rút gọn.

#### Scenario: Hiển thị logo trên nền sáng và nền xanh

- **WHEN** người dùng mở console, trang đăng nhập hoặc trang đổi mật khẩu bắt buộc
- **THEN** logo phù hợp với nền hiển thị và tên thương hiệu có tên truy cập ở những nơi logo tự truyền đạt tên

#### Scenario: Kiểm tra logo đầy đủ

- **WHEN** dùng logo chính hoặc logo ngang ở kích thước tiêu chuẩn
- **THEN** có thể nhận ra ba quỹ đạo nguyên tử, người dùng trung tâm và sáu nút người dùng kết nối
- **AND** logo dùng hình vector phẳng, nét đều, bố cục cân đối, màu xanh và trắng trên nền trong suốt

### Requirement: Biểu tượng web trên trình duyệt và màn hình chính

Web MUST cung cấp favicon SVG, ICO, PNG 16×16 và 32×32, Apple touch icon 180×180 và icon manifest 192×192 và 512×512. Metadata trên các trang công khai và console MUST trỏ đến một bộ icon nhất quán.

#### Scenario: Nhận diện trên tab trình duyệt

- **WHEN** trình duyệt chọn favicon ở kích thước 16×16
- **THEN** icon hiển thị được quỹ đạo rút gọn và người dùng trung tâm
- **AND** mỗi định dạng hoặc kích thước có khai báo nhất quán và tài nguyên được tải thành công

#### Scenario: Đọc manifest và icon màn hình chính

- **WHEN** trình duyệt tải manifest hoặc icon Apple
- **THEN** manifest nhận diện Manager Social và khai báo đúng hai icon 192×192 và 512×512
- **AND** Apple touch icon có kích thước 180×180

### Requirement: Giao diện sáng nhất quán

Web MUST mặc định hiển thị theme sáng và sử dụng nền trang trung tính, bề mặt trắng và palette thương hiệu xanh theo vai trò. Thành phần dùng chung MUST thể hiện nhất quán các trạng thái mặc định, hover, active, selected, focus và disabled khi áp dụng.

#### Scenario: Xem điều hướng và nội dung

- **WHEN** người dùng mở một trang console
- **THEN** menu bên có nền trắng, mục hiện hành có nền xanh nhạt và chữ xanh đủ tương phản, thanh đầu console dùng nền xanh và vùng nội dung dùng các bề mặt trắng trên nền trung tính

#### Scenario: Phân biệt trạng thái

- **WHEN** giao diện hiển thị badge, cảnh báo, lỗi biểu mẫu hoặc thông báo
- **THEN** màu trạng thái mang ý nghĩa phản hồi tương ứng, kèm nhãn hoặc ký hiệu phù hợp mà người dùng có thể hiểu khi không phân biệt được màu

### Requirement: Điều hướng bàn phím và bố cục co giãn

Web MUST đáp ứng ngưỡng tương phản WCAG AA cho chữ và chỉ báo điều khiển cần thiết, hiển thị focus rõ ràng và giữ các thao tác hiện có ở kích thước mobile, tablet và desktop.

#### Scenario: Dùng bàn phím trên các bề mặt khác nhau

- **WHEN** người dùng di chuyển focus qua liên kết bỏ qua điều hướng, sidebar, thanh đầu, biểu mẫu, dropdown hoặc dialog
- **THEN** focus nhìn thấy được, mục tập trung không bị che và các thành phần tương tác có tên truy cập phù hợp
- **AND** dropdown, menu di động và dialog giữ hành vi bàn phím hiện có, gồm đóng và trả focus về nút mở khi phù hợp

#### Scenario: Xem danh sách hoặc biểu mẫu ở 320 CSS px

- **WHEN** người dùng mở trang ở viewport rộng 320 CSS px, kể cả dữ liệu có tên hoặc chuỗi dài
- **THEN** trang không cuộn ngang và nút, trường nhập cùng phản hồi vẫn truy cập được
- **AND** bảng cần bố cục hai chiều cuộn trong vùng bảng
