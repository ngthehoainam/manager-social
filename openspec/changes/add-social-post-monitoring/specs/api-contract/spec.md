# Giao tiếp API

## MODIFIED Requirements

### Requirement: Kiểm tra nguồn gửi và kích thước yêu cầu

API MUST giới hạn body của các yêu cầu dưới `/api/*` ở 64 KiB và yêu cầu `Origin` trùng chính xác `WEB_ORIGIN` cho các phương thức ghi của console. Hai endpoint tích hợp `POST /api/v1/desktop/import-batches` và `POST /api/v1/desktop/connections/:id/access` xác thực bằng bearer token đúng phạm vi thay cho phiên và Origin.

#### Scenario: Yêu cầu ghi không có nguồn tin cậy

- **WHEN** một yêu cầu ghi có kích thước hợp lệ đến API web từ Origin khác cấu hình hoặc thiếu Origin
- **THEN** API trả `403`

#### Scenario: Body vượt giới hạn

- **WHEN** body của một yêu cầu API vượt quá 64 KiB
- **THEN** API trả `413`

#### Scenario: Ứng dụng bên ngoài thiếu quyền nhập

- **WHEN** ứng dụng gửi lô thiếu bearer token hợp lệ hoặc token không có quyền `import:write`
- **THEN** API trả `401` hoặc `403` tương ứng trước khi ghi dữ liệu

### Requirement: Chuyển tiếp từ web đến API Worker

Web MUST chuyển tiếp `GET`, `POST` và `PATCH` của các tài nguyên `auth`, `users` và `social` dưới `/api/v1/` đến API nội bộ. Web chuyển tiếp query string cùng `Cookie`, `Content-Type`, `Origin`, `CF-Connecting-IP` nếu có. Với hai đường dẫn tích hợp đã nêu, web chuyển tiếp `Authorization` và `Content-Type`.

#### Scenario: API trả phản hồi

- **WHEN** web chuyển tiếp yêu cầu cho tài nguyên được hỗ trợ và nhận được phản hồi từ API
- **THEN** web trả trạng thái và body của API, chuyển tiếp cookie được đặt nếu có và yêu cầu trình duyệt không lưu cache

#### Scenario: Tài nguyên nằm ngoài danh sách chuyển tiếp

- **WHEN** web nhận yêu cầu đến tài nguyên ngoài danh sách cho phép dưới `/api/v1/` qua phương thức được hỗ trợ
- **THEN** web trả `404` và không gọi API Worker

#### Scenario: API Worker không phản hồi

- **WHEN** thao tác chuyển tiếp của web đến API ném lỗi
- **THEN** web trả `503` với `error.code` là `SERVICE_UNAVAILABLE`
