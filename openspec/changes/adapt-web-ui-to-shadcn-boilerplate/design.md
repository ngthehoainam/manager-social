# Thiết kế giao diện theo template Horizon UI

## Context

`web` dùng Next.js App Router, Tailwind 4 và các primitive shadcn/Radix. `AppShell` và `Topbar` nhận thông tin tài khoản từ layout đã kiểm tra phiên. Console đang chạy với locale `vi`. Template cục bộ `shadcn-nextjs-boilerplate` dùng Next.js 15, Tailwind 3 và có tệp `LICENSE` ghi MIT. Các đường dẫn template trong tài liệu này tính từ thư mục đó.

## Goals / Non-Goals

Tái hiện cấu trúc, bảng màu và thứ tự các khối của template bằng các thành phần có sẵn trong dự án. Dùng tên, logo và dữ liệu Manager Social. Các trang tiếp tục thực hiện thao tác qua luồng xác thực, quyền, route và hợp đồng nghiệp vụ hiện có. API thống kê mới hỗ trợ riêng cho biểu đồ tổng quan.

## Decisions

### Đối chiếu từng vùng giao diện

| Nguồn trong template                                                                                       | Áp dụng trong Manager Social                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/layout/index.tsx`, `components/sidebar/Sidebar.tsx`, `components/sidebar/components/Links.tsx` | `AppShell` dùng hai cột từ 1280 px. Sidebar khoảng 300 px, cách mép 16–20 px và có cuộn riêng khi cần. Dùng logo, nhóm điều hướng và khối hồ sơ ở chân. Mục hiện hành là một hàng nền đặc với biểu tượng và chữ. Vị trí thẻ quảng bá của mẫu dành cho khối hồ sơ và lối vào tài khoản. |
| `components/navbar/NavbarAdmin.tsx`, `NavbarLinksAdmin.tsx`                                                | Topbar nổi theo chiều rộng cột nội dung, có ngữ cảnh trang phía trái và cụm nút tròn phía phải. Dùng menu tài khoản hiện có và nút đổi theme. Hiển thị sidebar trong `Sheet` dưới 1280 px, dùng chung nguồn điều hướng và quyền.                                                       |
| `components/dashboard/main/cards/MainChart.tsx`                                                            | Thẻ biểu đồ đầu tiên có viền nhẹ, biểu tượng trong vòng tròn, nhãn, tổng số nổi bật và biểu đồ đường toàn chiều rộng. Vùng biểu đồ cao khoảng 350 px trên desktop và co theo viewport nhỏ.                                                                                             |
| `components/dashboard/main/cards/MainDashboardTable.tsx`                                                   | Thẻ bảng nằm ngay sau biểu đồ. Header, hàng phân cách và vùng cuối thẻ theo mẫu. Vùng cuối thẻ dẫn đến danh sách đầy đủ. Bảng dùng các cột bài viết, nền tảng, ngày đăng và theo dõi.                                                                                                  |
| `components/auth/index.tsx`, `components/auth/AuthUI.tsx`                                                  | Từ 1280 px, biểu mẫu khoảng 420 px ở cột trái và vùng logo nền xanh coban chiếm khoảng 44–50% bên phải. Ở màn hình hẹp, biểu mẫu một cột đặt logo và nút đổi theme trong luồng nội dung.                                                                                               |

`PageHeading`, `Card`, `Table`, `DataTable`, `ListToolbar`, `FormField`, `Dialog`, `Sheet` và `DropdownMenu` dùng cùng hệ token. `/vi/account`, các trang quản lý tài khoản, bài viết, tác giả, nhập CSV và cài đặt kế thừa khung console, nền, viền, nút và typography này. Giữ một `h1` trong vùng nội dung và để topbar hiển thị ngữ cảnh ngắn. Ở dashboard, mô tả và lối tắt theo vai trò tiếp tục đáp ứng các tiêu chí của console hiện có.

### Token và lựa chọn theme

Đặt token tại `web/src/app/shadcn.css` và các quy tắc khung trang tại `globals.css`. Dùng Inter cục bộ. Mốc thị giác lấy theo các lớp zinc và bề mặt của template, thêm xanh coban cho nút chính, mục đang chọn, liên kết và focus.

| Vai trò                  | Theme sáng                   | Theme tối                   |
| ------------------------ | ---------------------------- | --------------------------- |
| Nền trang và bề mặt      | `#ffffff`, nền phụ `#fafafa` | `#09090b`, bề mặt `#18181b` |
| Chữ chính và chữ phụ     | `#09090b`, `#52525b`         | `#fafafa`, `#a1a1aa`        |
| Viền thẻ                 | `#e4e4e7`                    | `#27272a`                   |
| Nút chính, mục đang chọn | `#1d4ed8` và chữ trắng       | `#60a5fa` và chữ `#09090b`  |

Giữ bán kính cơ bản 10 px và token riêng cho lỗi, cảnh báo, thành công và focus. Chọn cookie theme có phạm vi toàn web để layout theo locale có thể gắn theme khi render HTML lần đầu. Cookie biểu diễn lựa chọn trên trình duyệt và độc lập với phiên đăng nhập. Thay đổi theme cập nhật giao diện và cookie trong cùng thao tác. Cách này cho theme nhất quán giữa các route và tránh đổi nền khi ứng dụng vừa khởi tạo.

### Dữ liệu tổng quan

- Nhánh `super_admin` đọc song song `GET /api/v1/social/dashboard/post-counts` và trang đầu của `GET /api/v1/social/posts` từ server, dùng cơ chế `socialGet` hiện có. Nhánh `branch_manager` render từ thông tin phiên. Tách trạng thái tải và lỗi của hai khối trong trang để mỗi khối còn hoạt động khi khối kia lỗi. Luồng xử lý phiên hết hạn và yêu cầu đổi mật khẩu dùng chung với console.
- Đặt endpoint thống kê dưới router Social đang dùng `authenticate`, `passwordChangeCleared` và `superAdmin`. Gom nhóm theo tháng trong một truy vấn D1 có cửa sổ 12 tháng. Với `published_precision = 'date'`, dùng ngày đã lưu. Với `datetime`, chuyển giá trị UTC theo múi giờ `Asia/Ho_Chi_Minh` trước khi lấy tháng. Điền tháng rỗng bằng `0` và tính tổng từ 12 điểm. Truy vấn đọc trên schema hiện có.
- Bảng dùng bảy phần tử đầu của `PageResult<SocialPost>`, giữ thứ tự và liên kết chi tiết của danh sách mặc định. Dùng các primitive bảng và trạng thái hiện có để giữ cùng cách diễn giải dữ liệu.
- Biểu đồ chỉ biểu diễn 12 điểm trong một chuỗi. Dùng một thành phần biểu đồ nhỏ với trục và dữ liệu văn bản kèm theo, đủ để đọc khi thao tác bằng bàn phím hoặc công nghệ hỗ trợ. Trạng thái trống và lỗi chiếm cùng vị trí với vùng biểu đồ.

## Risks / Trade-offs

- **Tương phản và lớp nổi**. Viền thẻ và nền bán trong suốt giống template có thể quá nhạt. Dùng token viền điều khiển và focus có tương phản riêng. Kiểm tra vị trí focus khi cuộn và thứ tự lớp của topbar, Sheet, dropdown và dialog.
- **Đếm tháng ở ranh giới múi giờ**. Dữ liệu CSV có cả ngày thuần và thời điểm UTC. Dùng fixture sát giao tháng để xác nhận mỗi kiểu dữ liệu vào đúng tháng.
- **Độ trễ đọc D1**. Đọc thống kê bằng truy vấn gom nhóm có giới hạn. Đối chiếu kế hoạch truy vấn và thời gian với dữ liệu thử đại diện khi triển khai.
- **Thứ tự tích hợp OpenSpec**. Delta `web-brand-identity` thay thế yêu cầu palette xanh trong change nhận diện đang mở. Khi đồng bộ hoặc archive, đưa yêu cầu gốc từ `implement-brand-identity-design-system` vào spec chính trước, rồi đồng bộ delta của change này. Dùng `refresh-manager-social-ui` làm mốc hồi quy cho hành vi trang và lối tắt. Đối chiếu các đoạn mô tả màu cũ trong tài liệu nhận diện khi cập nhật.

## Migration Plan

Tích hợp nền layout và primitive hiện có, bổ sung endpoint đọc, sau đó nối dashboard và hoàn thiện các màn hình. Kiểm tra màu sáng và tối trên cùng fixture, rồi chạy các bước kiểm tra workspace. Triển khai API trước web vì web dùng endpoint mới. Khi hoàn tác, khôi phục phiên bản web trước rồi hoàn tác API nếu cần. Dữ liệu dùng schema hiện có xuyên suốt.
