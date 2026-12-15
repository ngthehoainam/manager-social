# Proposal

## Why

Manager Social đã có logo nguyên tử, theme sáng và các thành phần dùng chung. Console, trang xác thực và nhóm trang mạng xã hội hiện sử dụng các biến thể màu, kiểu chữ và trạng thái tương tác thiếu nhất quán. Bộ nhận diện mới sẽ thống nhất giao diện và làm rõ tính kết nối, quản lý tập trung và bảo mật của sản phẩm.

## What Changes

- Cung cấp bộ logo vector gốc và bộ icon trình duyệt, Apple và web manifest mang tên Manager Social.
- Chuẩn hóa token màu theo vai trò, typography, khoảng cách, bo góc và trạng thái tương tác qua Tailwind CSS và CSS variables hiện có.
- Áp dụng hệ thống vào điều hướng, dashboard, xác thực, tài khoản, quản lý người dùng và giao diện mạng xã hội đang có. Giữ các thao tác, dữ liệu và quyền truy cập hiện hành.
- Kiểm tra tương phản, thao tác bàn phím và hiển thị ở viewport mobile, tablet và desktop. Ghi lại hướng dẫn nhận diện và kết quả kiểm tra.

## Capabilities

### New Capabilities

- `web-brand-identity` quy định nhận diện, icon, theme sáng và hành vi hiển thị có thể kiểm chứng của hệ thống giao diện web.

### Modified Capabilities

## Impact

- Phạm vi triển khai tập trung ở `web/public/`, metadata trong `web/src/app/[locale]/layout.tsx`, CSS theme, layout, thành phần dùng chung và các trang web đang tiêu thụ chúng. `BRAND_GUIDELINES.md` ghi quy tắc sử dụng logo và token.
- API, xác thực, phân quyền, schema dữ liệu, route và ứng dụng Electron đồng bộ dữ liệu nằm ngoài phạm vi. Kế hoạch tái sử dụng dependency hiện có.
