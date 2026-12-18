# Checklist triển khai

## 1. Nền giao diện

- [x] 1.1 Chuẩn hóa token bề mặt, viền, bán kính, khoảng cách, trạng thái và focus trong `web/src/app/shadcn.css` và `globals.css`. Kiểm tra chữ, nút, badge và input ở trạng thái thường, hover, focus, lỗi và vô hiệu hóa trên nền trắng và nền trung tính.
- [x] 1.2 Chuẩn hóa các mẫu `PageHeading`, `ListToolbar`, `Table`/`DataTable`, `FormField` và phản hồi đang tải, trống hoặc lỗi. Kiểm tra một trang danh sách và một biểu mẫu hiện có với dữ liệu dài, rồi chạy `npm run typecheck --workspace @manager-social/web`.

## 2. Điều hướng và tổng quan

- [x] 2.1 Cập nhật `AppShell`, sidebar và topbar theo bố cục trong [thiết kế](design.md). Kiểm tra mục đang chọn ở route cha và route chi tiết, menu tài khoản, liên kết bỏ qua điều hướng và Sheet mobile với cả hai vai trò.
- [x] 2.2 Tổ chức lại `/vi` thành tiêu đề và lưới thẻ tác vụ. Kiểm tra đích đến của từng thẻ với quản trị viên và người dùng thường, đồng thời thử ở desktop và mobile.

## 3. Đăng nhập và tài khoản

- [x] 3.1 Cập nhật `/vi/login` với card biểu mẫu và vùng nhận diện thích ứng theo màn hình. Kiểm tra đăng nhập thành công, sai mật khẩu, trạng thái đang gửi, nút hiện mật khẩu và thứ tự Tab.
- [ ] 3.2 Đồng bộ `/vi/change-password` và `/vi/account` với mẫu biểu mẫu mới. Đã kiểm tra màn hình đổi mật khẩu bắt buộc, đăng xuất và validation qua API. Người dùng sẽ gửi biểu mẫu đổi mật khẩu trên UI và kiểm tra điều hướng sau khi đổi.

## 4. Màn hình nghiệp vụ

- [x] 4.1 Áp dụng mẫu mới cho `/vi/users`. Kiểm tra tìm kiếm, phân trang, hộp thoại tạo hoặc sửa tài khoản và hiển thị mật khẩu tạm với dữ liệu thử. Kiểm tra trạng thái trống, lỗi và focus trả về nút mở.
- [x] 4.2 Đồng bộ danh sách bài viết, bài đã theo dõi, danh sách tác giả và các trang chi tiết. Kiểm tra lọc theo URL, phân trang khi có, thao tác theo dõi, mở chi tiết và cuộn bảng ở 320 px.
- [x] 4.3 Đồng bộ các trang nhập CSV, thiết lập nền tảng và kết nối. Kiểm tra giao diện xem trước CSV, phản hồi xác nhận nhập và form cài đặt với fixture local. Dùng phản hồi giả lập để kiểm tra nút xuất Google Sheets khi môi trường local thiếu kết nối Drive.

## 5. Nghiệm thu tích hợp

- [x] 5.1 Kiểm tra đăng nhập → tổng quan → danh sách → chi tiết → đăng xuất với hai vai trò ở 320, 768 và 1440 CSS px. Kiểm tra bàn phím, focus, tương phản chữ và trạng thái, tên tiếng Việt dài, các chuỗi dài trong bảng và lỗi trình duyệt.
- [x] 5.2 Chạy `npm run typegen`, `npm run check` và `npm run build` ở thư mục gốc. Ghi kết quả và chụp các màn hình đại diện trên local để đối chiếu với [tiêu chí nghiệm thu](specs/web-console-ui/spec.md).

## 6. Sửa các điểm phát hiện khi đối chiếu spec

- [x] 6.1 Ghi nhận nút thao tác theo hàng khi chọn lệnh trong menu `/vi/users`. Thử mở menu bằng `ArrowDown` và `Enter` trên hai hàng, chọn Sửa tài khoản rồi nhấn `Escape`. Focus trở về đúng nút trên cả hai hàng.
- [x] 6.2 Phân biệt danh sách tác giả chưa có hồ sơ và bộ lọc không có kết quả. Đã thử nền tảng không có tác giả, xác nhận thông báo tương ứng và xóa lọc để hiện lại dữ liệu.
- [x] 6.3 Cho tên nền tảng, nhóm và tác giả xuống dòng trên thẻ bài viết. Đã thử nền tảng 120 ký tự và nhóm 500 ký tự liền ở 320 px, xác nhận chiều rộng trang không vượt viewport và nút Theo dõi đổi sang Bỏ theo dõi khi bấm.

## Ghi nhận kiểm tra ngày 17/12/2026

- Đã chạy `npm run typegen`, `npm run check`, `npm run build` và `git diff --check`: đều đạt. Build OpenNext cảnh báo tương thích Windows nhưng hoàn tất.
- Trên local đã thử đăng nhập đúng/sai, trạng thái đang gửi, đăng xuất, menu và tổng quan với hai vai trò. Ở 320 CSS px, các trang console đã mở không gây cuộn ngang; bảng tài khoản cuộn trong vùng riêng. Tìm kiếm không có kết quả và focus trả về nút tạo sau khi đóng dialog bằng Escape đã được xác minh.
- Đã xóa tài khoản thử và tệp seed local của lượt kiểm tra đầu. Khi đó các mục 3.1–5.2 còn mở để kiểm tra tương tác bổ sung.

## Ghi nhận tiếp tục ngày 17/12/2026

- Đã thử thứ tự Tab và nút hiện mật khẩu trên login; đăng nhập tài khoản có cờ đổi mật khẩu bắt buộc và kiểm tra trang `/vi/change-password` ở 320 px. Thao tác đổi mật khẩu thực tế qua UI dành cho người dùng verify sau; kiểm thử tích hợp API đã kiểm tra validation, đổi mật khẩu và phiên đăng nhập.
- Đã thử `/vi/users` với 16 tài khoản: phân trang 10 dòng, tìm kiếm, tạo và sửa, mật khẩu tạm, focus sau khi đóng dialog. Đã sửa thêm focus của hộp thoại mở từ menu thao tác.
- Đã nhập CSV hai bài viết qua giao diện local, lọc theo URL, theo dõi, mở chi tiết, xem bảng lịch sử ở 320 px và tạo hồ sơ tác giả. Đã thử tạo nền tảng và kết nối fixture; một khóa local không hợp lệ được thay bằng khóa hex hợp lệ vì local chưa có kết nối nào.
- Đã giả lập môi trường thiếu Drive bằng cách tạm để trống hai biến Drive local, xác minh nút Xuất báo lỗi tiếng Việt, rồi khôi phục cấu hình. Chưa thử tạo Google Sheets thật; người dùng verify phần tích hợp Drive sau.
- Đã kiểm tra các trang ở 320, 768 và 1440 CSS px với hai vai trò, không thấy cuộn ngang toàn trang hoặc lỗi console. Đã chụp login, đổi mật khẩu bắt buộc, tổng quan, bảng tài khoản và kết nối trong phiên trình duyệt.
- Chạy lại `npm run typegen`, `npm run check`, `npm run build` và `git diff --check`: đều đạt. Bộ dữ liệu fixture local được giữ để người dùng verify sau; các tệp seed SQL đã được xóa.
