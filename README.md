# Manager Social

Dự án gồm web Next.js, API Hono chạy trên Cloudflare Workers và cơ sở dữ liệu D1.

- **Đăng nhập** tại /vi/login hoặc /en/login. Tài khoản dùng mật khẩu tạm cần đặt mật khẩu mới trước khi vào dashboard.
- **Dashboard** tại /vi hoặc /en. Sidebar hiển thị menu phù hợp với vai trò và thu gọn trên màn hình nhỏ.
- **Tài khoản cá nhân** tại /vi/account hoặc /en/account. Người dùng có thể xem thông tin, đổi mật khẩu và đăng xuất qua menu tài khoản.
- **Quản lý tài khoản** tại /vi/users hoặc /en/users. Quản trị viên có thể tạo tài khoản, đổi vai trò, đặt lại mật khẩu, khóa hoặc mở khóa tài khoản và thu hồi phiên đăng nhập.

## Chạy local

Yêu cầu Node.js 22.14 trở lên và npm.

```sh
npm ci
npm run setup:local
npm run db:migrate
npm run db:admin --workspace @manager-social/api
npm run typegen
npm run dev
```

Mở http://localhost:3000 và lấy thông tin đăng nhập trong .local/admin-credentials.txt. API local chạy trên cổng 8787.

Khi triển khai bản đổi tên, người dùng có phiên đăng nhập cũ cần đăng nhập lại.

Trước khi triển khai production, đối chiếu `account_id`, `database_id` và `WEB_ORIGIN` trong `api/wrangler.jsonc` với tài nguyên Cloudflare của Manager Social.

## Kiểm tra

```sh
npm run check
npm run build
```

## Cấu trúc thư mục

- web/src/app chứa route đăng nhập, dashboard và tài khoản.
- web/src/components/layout chứa sidebar và thanh điều hướng.
- api/src/modules chứa xác thực và quản lý tài khoản.
- api/migrations tạo các bảng tài khoản, phiên đăng nhập, giới hạn đăng nhập và nhật ký thao tác trên D1 mới.
- packages/shared chứa kiểu dữ liệu và quy tắc kiểm tra đầu vào dùng chung.

Mã vai trò branch_manager được giữ để tài khoản cũ vẫn đăng nhập và hiển thị với quyền Người dùng. API tài khoản sử dụng phân quyền quản trị viên và người dùng.
