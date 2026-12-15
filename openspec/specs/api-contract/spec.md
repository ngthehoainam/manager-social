# Giao tiếp API

## Purpose

Ghi lại hợp đồng HTTP chung của API và cách ứng dụng web chuyển các yêu cầu xác thực, quản lý tài khoản đến API Worker.

## Requirements

### Requirement: Phản hồi JSON và mã yêu cầu

Các endpoint nghiệp vụ của API MUST trả dữ liệu thành công trong trường `data`. Lỗi do API xử lý MUST trả đối tượng `error` có `code`, `message` và `requestId`.

#### Scenario: Đường dẫn không tồn tại

- **WHEN** một yêu cầu đến API được xử lý như đường dẫn không tồn tại
- **THEN** API trả `404` với `error.code` là `NOT_FOUND`

#### Scenario: Lỗi ứng dụng hoặc lỗi HTTP

- **WHEN** yêu cầu gây lỗi được bộ xử lý lỗi API bắt
- **THEN** mã lỗi JSON có dạng `HTTP_<status>` và phản hồi từ `500` trở lên dùng thông báo lỗi chung

#### Scenario: Đối chiếu phản hồi với nhật ký

- **WHEN** API xử lý yêu cầu
- **THEN** API gắn header `X-Request-ID`, đặt `Cache-Control: no-store` và ghi mã yêu cầu, phương thức, đường dẫn, trạng thái và thời gian xử lý vào nhật ký

### Requirement: Kiểm tra nguồn gửi và kích thước yêu cầu

API MUST giới hạn body của các yêu cầu dưới `/api/*` ở 64 KiB và yêu cầu `Origin` trùng chính xác `WEB_ORIGIN` cho phương thức ngoài `GET`, `HEAD` và `OPTIONS`.

#### Scenario: Yêu cầu ghi không có nguồn tin cậy

- **WHEN** một yêu cầu ghi có kích thước hợp lệ đến API từ Origin khác cấu hình hoặc thiếu Origin
- **THEN** API trả `403`

#### Scenario: Body vượt giới hạn

- **WHEN** body của một yêu cầu API vượt quá 64 KiB
- **THEN** API trả `413`

### Requirement: Chuyển tiếp từ web đến API Worker

Web MUST chuyển tiếp `GET`, `POST` và `PATCH` trên các tài nguyên `auth` và `users` dưới `/api/v1/` đến API nội bộ. Web chuyển tiếp query string và các header `Cookie`, `Content-Type`, `Origin`, `CF-Connecting-IP` nếu có.

#### Scenario: API trả phản hồi

- **WHEN** web chuyển tiếp yêu cầu cho tài nguyên được hỗ trợ và nhận được phản hồi từ API
- **THEN** web trả trạng thái và body của API, chuyển tiếp cookie được đặt nếu có và yêu cầu trình duyệt không lưu cache

#### Scenario: Tài nguyên nằm ngoài danh sách chuyển tiếp

- **WHEN** web nhận yêu cầu đến một tài nguyên khác `auth` và `users` dưới `/api/v1/` qua một phương thức được hỗ trợ
- **THEN** web trả `404` và không gọi API Worker

#### Scenario: API Worker không phản hồi

- **WHEN** thao tác chuyển tiếp của web đến API ném lỗi
- **THEN** web trả `503` với `error.code` là `SERVICE_UNAVAILABLE`

### Requirement: Điểm kiểm tra API Worker

API Worker MUST cung cấp `GET /health` để xác nhận tiến trình API đang phản hồi.

#### Scenario: Kiểm tra API

- **WHEN** một client gọi trực tiếp `GET /health` trên API Worker
- **THEN** Worker trả `200` với `data.status` là `ok` và `data.service` là `manager-social-api`
