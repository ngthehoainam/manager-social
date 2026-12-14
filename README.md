# Manager Social

Dự án gồm web Next.js, API Hono chạy trên Cloudflare Workers và cơ sở dữ liệu D1.

- **Đăng nhập** tại `/vi/login`. Tài khoản dùng mật khẩu tạm cần đặt mật khẩu mới trước khi vào trang tổng quan.
- **Tổng quan** tại `/vi`. Thanh bên hiển thị mục phù hợp với vai trò và thu gọn trên màn hình nhỏ.
- **Tài khoản cá nhân** tại `/vi/account`. Người dùng có thể xem thông tin, đổi mật khẩu và đăng xuất qua menu tài khoản.
- **Quản lý tài khoản** tại `/vi/users`. Quản trị viên có thể tạo tài khoản, đổi vai trò, đặt lại mật khẩu, khóa hoặc mở khóa tài khoản và thu hồi phiên đăng nhập.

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

## Xuất bài viết sang Google Sheets

Nút **Xuất** tạo một bảng tính mới chứa bài viết khớp với bộ lọc hiện tại, tối đa 500 bài hoặc 4 MB. Sau khi xuất, chọn **Mở Google Sheets** để xem tệp.

1. Bật Google Drive API trong dự án Google Cloud của tài khoản dịch vụ.
2. Tạo thư mục trong **Bộ nhớ dùng chung** của Google Workspace và cấp cho email tài khoản dịch vụ quyền tạo tệp trong thư mục.
3. Đặt `GOOGLE_DRIVE_FOLDER_ID` bằng ID thư mục và `GOOGLE_SERVICE_ACCOUNT_JSON` bằng JSON của tài khoản dịch vụ trên một dòng trong `api/.dev.vars`. Với môi trường triển khai, đặt hai biến trong cấu hình bí mật của API Worker.

## Nhập dữ liệu mạng xã hội

Migration [0003_social.sql](api/migrations/0003_social.sql) tạo bảng bài viết, bình luận, nền tảng, nhóm, tác giả, kết nối và lịch sử nhập. Lệnh `npm run db:migrate` áp dụng các migration còn thiếu cho D1 local. Quản trị viên mở danh sách bài viết tại `/vi/posts`.

Trong console, quản trị viên tạo nền tảng tại **Cấu hình → Nền tảng**. Với CSV, mở trang nhập dữ liệu, chọn nền tảng và múi giờ nguồn, rồi xem trước trước khi xác nhận. Nhập bài viết trước bình luận để hệ thống đối chiếu ID bài cha. Có thể xem lại kết quả theo từng đợt trên trang nhập dữ liệu.

Ứng dụng ElectronJS bên ngoài gửi dữ liệu bằng `POST /api/v1/desktop/import-batches` trên URL web của Manager Social. Tại **Cấu hình → Tài khoản kết nối**, tạo kết nối thử nghiệm cho nền tảng có mã `facebook` và cấp token chỉ có quyền `import:write`. Lưu token khi console hiển thị và gửi bằng header `Authorization: Bearer <token>`. Nếu đã chạy setup local trước đây, bổ sung `SOCIAL_SECRET_KEY` vào `api/.dev.vars` theo mẫu `api/.dev.vars.example`. Tạo khóa bằng `node -p "require('node:crypto').randomBytes(32).toString('hex')"` và giữ nguyên khóa để đọc được các bí mật đã lưu.

Để cấu hình kết nối nguồn thử nghiệm local, chạy `npm run setup:local` để tạo `api/.dev.vars` với `SOCIAL_SECRET_KEY` ngẫu nhiên. Nếu file đã tồn tại, thêm khóa 64 ký tự hex theo `api/.dev.vars.example` và giữ nguyên khóa sau khi lưu bí mật, vì đổi khóa sẽ khiến bí mật đã mã hóa không thể giải mã. Khởi chạy API cùng web bằng `npm run dev`, tạo nền tảng `facebook`, rồi tạo tài khoản kết nối thử nghiệm với URL nguồn HTTP(S), phạm vi đọc `posts:read` hoặc `comments:read`, bí mật thử nghiệm và tên hiển thị. Bí mật được mã hóa bằng AES-GCM trước khi lưu trong D1. Trang cấu hình chỉ trả tên tham chiếu và trạng thái. API chỉ cấp bí mật cho ứng dụng ngoài repo sau khi bearer token hợp lệ có phạm vi `source:read` được gửi tới `POST /api/v1/desktop/connections/{id}/access`.

Để chạy API nguồn fixture, mở terminal thứ hai và đặt `SOCIAL_FIXTURE_TOKEN` bằng đúng bí mật đã nhập cho kết nối, sau đó chạy `npm run social:source-fixture`. Ví dụ PowerShell là `$env:SOCIAL_FIXTURE_TOKEN = 'fixture-secret'; npm run social:source-fixture`. Server chỉ lắng nghe trên `127.0.0.1:9898` theo mặc định. Gửi `GET http://127.0.0.1:9898/v1/posts` hoặc `/v1/comments` với `Authorization: Bearer <SOCIAL_FIXTURE_TOKEN>`. Fixture trả JSON mẫu có ID, tác giả, thời gian và chỉ số. Có thể đổi cổng bằng `SOCIAL_FIXTURE_PORT`. Để đọc thử thủ công, gọi API cấp quyền `source:read` cho kết nối, dùng bí mật nhận được trong bearer header tới hai endpoint fixture và đối chiếu các bản ghi trả về. Dừng server bằng Ctrl+C.

Gửi JSON với `Content-Type: application/json`, tối đa 100 dòng và 64 KiB mỗi yêu cầu. Nền tảng được xác định từ kết nối của token. Một lô bài viết tối thiểu có dạng sau.

```json
{
  "clientBatchId": "sync-20261212-01",
  "entries": [
    {
      "sourceRow": 1,
      "record": {
        "type": "post",
        "externalPostId": "900719925474099312345",
        "sourceTimezone": "Asia/Bangkok",
        "content": "Bài viết mẫu"
      }
    }
  ]
}
```

Để nhập bình luận, gửi `type: "comment"`, `externalPostId`, `externalCommentId` và `sourceTimezone`. ID nguồn là chuỗi. Kiểm tra `data.rows` và `data.totals` ngay cả khi API trả `200`, vì một lô có thể chứa dòng lỗi. Khi thử lại, giữ nguyên mã lô, thứ tự và nội dung JSON của các dòng. API trả lại kết quả lô đã ghi, hoặc `409` nếu mã lô đã dùng cho nội dung khác.

## Cấu trúc thư mục

- web/src/app chứa route đăng nhập, dashboard và tài khoản.
- web/src/components/layout chứa sidebar và thanh điều hướng.
- api/src/modules chứa xác thực và quản lý tài khoản.
- api/migrations tạo các bảng tài khoản, phiên đăng nhập, giới hạn đăng nhập và nhật ký thao tác trên D1 mới.
- packages/shared chứa kiểu dữ liệu và quy tắc kiểm tra đầu vào dùng chung.

Mã vai trò branch_manager được giữ để tài khoản cũ vẫn đăng nhập và hiển thị với quyền Người dùng. API tài khoản sử dụng phân quyền quản trị viên và người dùng.
