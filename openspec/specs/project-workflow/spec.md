# Quy trình chạy và kiểm tra dự án

## Purpose

Ghi nhận quy trình phát triển local, kiểm tra thay đổi trên GitHub và cách cấu hình hiện có chuẩn bị API cùng web để chạy trên Cloudflare.

## Requirements

### Requirement: Khởi tạo môi trường phát triển

Repo MUST cung cấp script tạo cấu hình phát triển, tạo tài khoản quản trị local, áp dụng migration D1 local và chạy đồng thời API cùng web.

#### Scenario: Chuẩn bị lần đầu

- **WHEN** chạy `npm run setup:local` trên checkout chưa cấu hình
- **THEN** script tạo cấu hình local cho API và web, seed SQL cho tài khoản quản trị local và file thông tin đăng nhập trong `.local/`

#### Scenario: Chạy lại lệnh khởi tạo

- **WHEN** chạy `npm run setup:local` sau khi đã có cấu hình và seed local
- **THEN** script giữ cấu hình, seed và thông tin đăng nhập hiện có

#### Scenario: Áp dụng cơ sở dữ liệu và khởi động

- **WHEN** người phát triển áp dụng migration local và seed quản trị rồi chạy `npm run dev`
- **THEN** web chạy ở cổng 3000 và API ở cổng 8787 với cơ sở dữ liệu local

### Requirement: Tạo SQL quản trị từ dòng lệnh

Các script dòng lệnh tạo tài khoản hoặc đặt lại mật khẩu MUST đọc mật khẩu từ stdin, băm trước khi ghi và tạo file SQL mới để người vận hành áp dụng riêng.

#### Scenario: Tạo seed tài khoản

- **WHEN** chạy `scripts/create-user.mjs` với đầu vào hợp lệ
- **THEN** file SQL chứa câu lệnh thêm tài khoản với vai trò được chọn và mật khẩu đã băm

#### Scenario: Tạo SQL đặt lại mật khẩu

- **WHEN** chạy `scripts/reset-password.mjs` với đầu vào hợp lệ và áp dụng SQL trên cơ sở dữ liệu có tài khoản đích
- **THEN** mọi phiên của tài khoản bị thu hồi, mật khẩu được thay, tài khoản được kích hoạt và phải đổi mật khẩu ở lần đăng nhập kế tiếp

### Requirement: Kiểm tra file đã stage

Hook pre-commit MUST chạy `lint-staged` để áp dụng ESLint và Prettier theo loại file đã stage.

#### Scenario: Commit có thay đổi mã nguồn

- **WHEN** Git chạy hook Husky với các file JavaScript hoặc TypeScript đã stage
- **THEN** hook chạy ESLint tự sửa lỗi có thể sửa, chạy Prettier và chặn commit nếu lệnh thất bại

### Requirement: Kiểm tra và đóng gói trên GitHub

Workflow `CI` MUST chạy job `validate` trên Ubuntu với Node.js 22 cho sự kiện `push` và `pull_request`.

#### Scenario: Chạy các bước kiểm tra

- **WHEN** job `validate` được kích hoạt
- **THEN** job kiểm tra lockfile đa nền tảng, cài dependencies tùy chọn, sinh kiểu Cloudflare, chạy lint, kiểm tra định dạng, kiểm tra kiểu, unit test, integration test và build

#### Scenario: Hoàn tất bước build

- **WHEN** job chạy lệnh build
- **THEN** Wrangler đóng gói API ở chế độ dry-run, OpenNext đóng gói web thành Worker và job kết thúc ở bước xác thực bản build

### Requirement: Kết nối các thành phần khi chạy

Web MUST gọi API local qua cổng 8787 trong môi trường phát triển. Trên Cloudflare, web MUST gọi API Worker qua service binding `API` và API MUST truy cập D1 qua binding `DB`.

#### Scenario: Gọi API trong môi trường Cloudflare

- **WHEN** web Worker xử lý một yêu cầu cần tới API
- **THEN** yêu cầu được gửi đến Worker `manager-social-api` qua binding nội bộ

#### Scenario: Triển khai hoặc migrate production

- **WHEN** người vận hành cần cập nhật tài nguyên production
- **THEN** repo cung cấp các lệnh deploy API, deploy web và migrate D1 production riêng ngoài job CI
