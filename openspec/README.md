# Đặc tả hiện trạng Manager Social

Bộ đặc tả này được trích từ mã nguồn, test và cấu hình trong working tree của `manager-social`. Mỗi đặc tả mô tả hành vi hiện có bằng yêu cầu và tình huống kiểm chứng. Dùng các tài liệu này làm mốc khi đề xuất thay đổi OpenSpec tiếp theo.

| Đặc tả                                                            | Nguồn đối chiếu chính                                                                                                                                                                      |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Xác thực và phiên đăng nhập](specs/authentication/spec.md)       | [Module xác thực](../api/src/modules/auth), [middleware xác thực](../api/src/middleware/auth.ts), [quy tắc đầu vào](../packages/shared/src/index.ts)                                       |
| [Tài khoản cá nhân](specs/personal-account/spec.md)               | [Giao diện tài khoản và mật khẩu](../web/src/features/auth/components), [kiểm tra phiên trên web](../web/src/lib/server/session.ts), [test API](../tests/api.integration.mjs)              |
| [Quản lý tài khoản](specs/user-management/spec.md)                | [Module quản lý tài khoản](../api/src/modules/users), [giao diện danh sách](../web/src/features/users/components/users-page.tsx), [hợp đồng dữ liệu](../packages/shared/src/contracts.ts)  |
| [Console đa ngôn ngữ](specs/localized-console/spec.md)            | [Định tuyến i18n](../web/src/i18n/routing.ts), [các trang theo ngôn ngữ](../web/src/app/%5Blocale%5D), [bố cục điều hướng](../web/src/components/layout)                                   |
| [Giao tiếp API](specs/api-contract/spec.md)                       | [Điểm vào API](../api/src/index.ts), [route chuyển tiếp của web](../web/src/app/api/v1/%5B...path%5D/route.ts)                                                                             |
| [Dữ liệu và nhật ký tài khoản](specs/account-persistence/spec.md) | [Migration D1](../api/migrations), [ghi nhật ký thao tác](../api/src/db/audit.ts), [băm mật khẩu](../api/src/lib/password.ts)                                                              |
| [Chạy local, build và CI](specs/project-workflow/spec.md)         | [Script dự án](../package.json), [script local và quản trị](../scripts), [CI](../.github/workflows/ci.yml), [Wrangler API](../api/wrangler.jsonc) và [Wrangler web](../web/wrangler.jsonc) |

## Phạm vi đối chiếu

Dashboard hiện hiển thị tiêu đề và mô tả. Danh sách tài khoản hiện tải toàn bộ dữ liệu rồi tìm kiếm tại trình duyệt. Giao diện ẩn menu thao tác của dòng tài khoản quản trị viên đang đăng nhập. API từ chối tự sửa và tự đặt lại mật khẩu qua nhóm quản lý tài khoản, đồng thời cho phép quản trị viên thu hồi tất cả phiên của chính mình.

Đặc tả Cloudflare mô tả cấu hình trong repo. Trạng thái bản triển khai, tài nguyên và dữ liệu production được quản lý trên Cloudflare.
