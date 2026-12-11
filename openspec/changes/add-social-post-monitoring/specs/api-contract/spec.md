# Giao tiếp API

## MODIFIED Requirements

### Requirement: Kiểm tra nguồn gửi và kích thước yêu cầu

API MUST giới hạn body của các yêu cầu dưới `/api/*` ở 64 KiB và yêu cầu `Origin` trùng chính xác `WEB_ORIGIN` cho các phương thức ngoài `GET`, `HEAD` và `OPTIONS`. Riêng hai endpoint `POST /api/v1/desktop/connections/:id/access` và `POST /api/v1/desktop/import-batches` MUST xác thực quyền ứng dụng Electron bằng bearer token đúng phạm vi trước khi xử lý yêu cầu và không dựa vào cookie hay Origin.

#### Scenario: Yêu cầu ghi không có nguồn tin cậy

- **WHEN** một yêu cầu ghi có kích thước hợp lệ đến API web từ Origin khác cấu hình hoặc thiếu Origin
- **THEN** API trả `403`

#### Scenario: Body vượt giới hạn

- **WHEN** body của một yêu cầu API vượt quá 64 KiB
- **THEN** API trả `413`

#### Scenario: Yêu cầu Electron thiếu quyền

- **WHEN** một yêu cầu đến endpoint Electron không có bearer token hợp lệ hoặc không đủ quyền cho thao tác dự định
- **THEN** API trả `401` hoặc `403` tương ứng mà không truy xuất bí mật nguồn hay ghi dữ liệu

### Requirement: Chuyển tiếp từ web đến API Worker

Web MUST chuyển tiếp `GET`, `POST` và `PATCH` của các tài nguyên `auth`, `users`, `social` và hai đường dẫn Electron đã cho phép dưới `/api/v1/` đến API nội bộ. Với tài nguyên web, web chuyển tiếp query string cùng `Cookie`, `Content-Type`, `Origin`, `CF-Connecting-IP` nếu có. Với đường dẫn Electron, web MUST chuyển tiếp `Authorization` và `Content-Type`.

#### Scenario: API trả phản hồi

- **WHEN** web chuyển tiếp yêu cầu cho tài nguyên được hỗ trợ và nhận được phản hồi từ API
- **THEN** web trả trạng thái và body của API, chuyển tiếp cookie được đặt nếu có và yêu cầu trình duyệt không lưu cache

#### Scenario: Tài nguyên nằm ngoài danh sách chuyển tiếp

- **WHEN** web nhận yêu cầu đến tài nguyên hoặc đường dẫn Electron không thuộc danh sách cho phép dưới `/api/v1/` qua phương thức được hỗ trợ
- **THEN** web trả `404` và không gọi API Worker

#### Scenario: API Worker không phản hồi

- **WHEN** thao tác chuyển tiếp của web đến API ném lỗi
- **THEN** web trả `503` với `error.code` là `SERVICE_UNAVAILABLE`
