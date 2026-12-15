# Tasks

Chỉ thực hiện checklist sau khi người dùng duyệt Phase 2. Xem [Design](design.md) và [đặc tả nhận diện](specs/web-brand-identity/spec.md) để đối chiếu.

## 1. Phase 3 · Logo, icon và metadata

- [x] 1.1 Vẽ năm SVG chính, trắng, biểu tượng riêng, ngang và app icon trong `web/public/brand/`. Kiểm tra `viewBox`, hình học, bảng màu, nền trong suốt, nội dung vector và khả năng đọc trên nền tương ứng. Ghi biến thể và quy tắc dùng logo vào `BRAND_GUIDELINES.md`.
- [x] 1.2 Tạo SVG favicon, ICO 16/32, PNG 16/32, Apple 180 và PNG 192/512. Kiểm tra kích thước, khung ICO, người dùng và quỹ đạo ở 16 px. Ghi nguồn hình và cách tái xuất vào hướng dẫn.
- [x] 1.3 Thêm manifest và cập nhật metadata trong layout `[locale]`. Xác minh `<head>` trên đăng nhập và console có tên sản phẩm, đúng liên kết icon và manifest. Đối chiếu URL, HTTP status, MIME, kích thước và `start_url`.

## 2. Phase 4 · Token và typography

- [x] 2.1 Đặt palette, alias shadcn/Tailwind, typography, khoảng cách, radius và shadow tại theme hiện có. Kiểm tra giá trị tính toán cho nền, màu chữ, selection, outline và mọi cặp màu chữ/trạng thái. Ghi token, cách chọn cặp tương phản và quy tắc chart trong `BRAND_GUIDELINES.md`.
- [x] 2.2 Nạp Inter qua `next/font/local`, kèm font có dấu tiếng Việt và giấy phép. Xác minh glyph tiếng Việt, chữ 14 px cơ sở và font fallback.

## 3. Phase 5 · Layout và component

- [x] 3.1 Cập nhật `BrandLogo`, sidebar, topbar, dashboard và khung hai trang xác thực. Kiểm tra logo và mô tả tiếng Việt, mục đang chọn, focus trên nền xanh, shortcut theo quyền và đóng menu mobile khi điều hướng.
- [ ] 3.2 Chuẩn hóa button, input, native select, dropdown, card, page heading, table, dialog, sheet, badge, alert, skeleton và Sonner. Kiểm tra state mặc định, hover, active, selected, focus, invalid, loading và disabled theo từng loại thành phần, cùng thao tác bàn phím của Radix.
- [ ] 3.3 Áp dụng thành phần và token tại tài khoản, quản lý người dùng, danh sách và chi tiết mạng xã hội. Kiểm tra bộ lọc, phân trang, thông báo, trạng thái rỗng và chuỗi dài. Giữ nguyên tham số URL, thao tác và dữ liệu trả về.

## 4. Phase 6 · Kiểm tra tích hợp

- [x] 4.1 Chạy `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` và `npm run build`. Lưu kết quả từng lệnh, phân biệt lỗi đã có sẵn với hồi quy từ thay đổi này. Đối chiếu `npm run typegen` với CI nếu kiểm tra kiểu hoặc build cần kiểu Worker được sinh lại.
- [ ] 4.2 Chạy ứng dụng local và kiểm tra bằng trình duyệt ở 320×800, 390×844, 768×1024, 1280×900 và 1440×900 khi công cụ hỗ trợ. Đo overflow cấp tài liệu, kiểm tra menu, bảng, form, trạng thái phản hồi, logo và icon thực tế. Ghi rõ viewport hoặc luồng nào bị chặn.
- [ ] 4.3 Kiểm tra hồi quy đăng nhập, đổi mật khẩu tạm, đăng xuất, tài khoản, phân quyền, bộ lọc và phân trang bằng dữ liệu local được phép. Kiểm tra `Tab`, `Shift+Tab`, phím mũi tên, `Escape`, trả focus, tên truy cập và chế độ giảm chuyển động.

## 5. Phase 7 · Bàn giao

- [ ] 5.1 Đối chiếu mã và tài liệu với đặc tả, rà soát diff và bàn giao danh sách file, kết quả kiểm tra, quyết định thiết kế và giới hạn. Xác nhận thay đổi cục bộ có sẵn của người dùng được giữ nguyên.
