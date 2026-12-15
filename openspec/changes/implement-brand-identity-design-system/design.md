# Design

## Context

Web dùng Next.js App Router, React, Tailwind CSS v4, shadcn/Radix, Lucide và Sonner. `shadcn.css` có theme sáng và ánh xạ `@theme inline`. `globals.css` có CSS cho shell, xác thực và một số giao diện mạng xã hội. Layout `[locale]` đặt metadata và toaster. Các trang xác thực, sidebar và dashboard cùng gọi `BrandLogo`. Favicon hiện trỏ đến `atom.svg` và `atom-180.png`.

## Goals / Non-Goals

- Giữ một nguồn token cho CSS và Tailwind. Cập nhật component hiện có qua kho biến và variant của chúng.
- Chuẩn hóa nhận diện và hiển thị của web trên các kích thước màn hình hiện có.
- Ngoài phạm vi gồm chức năng nghiệp vụ, desktop Electron, thay đổi routing và phân quyền, hệ thống dark mode, chế độ offline và màn hình tab hoặc biểu đồ mới.

## Decisions

### Logo và metadata

- Dùng **Manager Social** từ README cho wordmark và tên ứng dụng. Giữ “Quản lý thông tin trên các nền tảng” ở vai trò mô tả tiếng Việt. Logo đặt trong sidebar, trang xác thực và dashboard dùng cùng API `BrandLogo`. Tên truy cập lấy từ chữ đi kèm hoặc `alt` khi logo đứng riêng.
- Vẽ SVG bằng hình học nguyên bản, với các quỹ đạo đối xứng, một người ở tâm, sáu nút người dùng đối xứng như ảnh tham chiếu do người dùng cung cấp. Dùng cùng độ dày nét trong mỗi biến thể, màu xanh và trắng, nền ngoài trong suốt. Dùng nét và hình phẳng, không camera, ổ khóa, glow, 3D hoặc hiệu ứng neon. Bản chính, trắng và ngang dùng hình đầy đủ. Bản chỉ biểu tượng tinh giản chi tiết nút. App icon và favicon ưu tiên người dùng trung tâm và quỹ đạo. Căn theo lưới kích thước nhỏ khi xuất 16 px, với khoảng hở đủ để các nét tách nhau.
- Đặt năm SVG trong `web/public/brand/`. Bản wordmark ngang dùng vector độc lập phông chữ để xuất đúng trên mọi môi trường. Xuất PNG đúng kích thước từ hình vector rút gọn, đóng gói ICO với khung 16×16 và 32×32 bằng công cụ sẵn có. Giữ các URL logo cũ trong đợt chuyển tiếp và chuyển tham chiếu nội bộ sang bộ mới.
- Dùng `Metadata.icons` và `Metadata.manifest` phù hợp cấu trúc layout `[locale]`, trỏ đến URL ổn định trong `web/public/`. Bổ sung `Viewport.themeColor` nếu áp dụng màu thanh trình duyệt. Manifest tĩnh dùng tên Manager Social, `lang: vi`, `start_url: /vi`, `scope: /`, màu thương hiệu và hai icon PNG `192x192` và `512x512`. `/vi` tiếp tục áp dụng kiểm tra phiên hiện có. Dùng duy nhất metadata tập trung để tránh khai báo trùng với cơ chế file đặc biệt của Next.

### Token và độ tương phản

- Khai báo giá trị ở `shadcn.css` và ánh xạ qua `@theme inline` cho lớp Tailwind. Card và popover kế thừa surface. Viền điều khiển dùng token input và viền phân nhóm dùng token border.

| Vai trò                                   | Giá trị                                    |
| ----------------------------------------- | ------------------------------------------ |
| Chính, hover, active                      | `#0866FF`, `#0052D9`, `#1D4ED8`            |
| Chính sáng, nền nhẹ, nền dịu              | `#60A5FA`, `#EFF6FF`, `#DBEAFE`            |
| Nền trang, surface                        | `#F0F2F5`, `#FFFFFF`                       |
| Chữ chính, chữ phụ                        | `#1C1E21`, `#65676B`                       |
| Viền phân nhóm, nền đang chọn, vòng focus | `#E4E6EB`, `#E7F3FF`, `#0866FF`            |
| Thành công, cảnh báo, lỗi, thông tin      | `#16A34A`, `#D97706`, `#DC2626`, `#0866FF` |

- Nút chính có chữ trắng trên nền `#0866FF` (4,82:1). Chữ xanh trên nền chọn dùng `#0052D9` (5,82:1) và dùng cùng cặp màu ở các nền nhạt khi đạt tương phản. Thanh đầu console dùng `#1D4ED8` với chữ trắng (6,70:1). Focus trong thanh dùng chỉ báo trắng tương phản với nền xanh. Các bề mặt sáng dùng token focus xanh với khoảng cách khỏi nút khi cần.
- Dùng token chữ trạng thái riêng trên nền nhạt. Ví dụ `#166534` trên `#F0FDF4` cho thành công (6,81:1) và `#92400E` trên `#FFFBEB` cho cảnh báo (6,84:1). Phân biệt token hành động nguy hiểm, token chữ lỗi và token nền lỗi để duy trì tương phản ở hover, toast và lỗi trường nhập. Huy hiệu mô tả vai trò và bộ đếm dùng màu trung tính. Trạng thái tài khoản và phản hồi dùng màu trạng thái theo ý nghĩa.
- Viền `#E4E6EB` dành cho phân nhóm. Chọn token viền input đậm hơn, ví dụ `#848892` đạt 3,55:1 trên bề mặt trắng và 3,16:1 trên nền trang. Đo lại trên các màu liền kề thực tế, kể cả trạng thái focus, hover và lỗi. Cặp màu được tính theo độ chói tương đối, với ngưỡng 4,5:1 cho chữ thường, 3:1 cho chữ lớn và 3:1 cho chỉ báo phi văn bản cần thiết. [WCAG 2.2 về tương phản chữ](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [WCAG 2.2 về tương phản phi văn bản](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### Typography và thành phần

- Đặt chữ cơ sở 14 px ở body, giữ kích thước root hiện tại để hệ rem của Tailwind hoạt động như trước. Dùng 24–28 px cho tiêu đề trang, 18–20 px cho đề mục, 14–16 px cho tiêu đề thẻ, radius 8–12 px và khoảng cách 4, 8, 12, 16, 24, 32, 48 px.
- Web hiện dùng system sans-serif và chưa nạp webfont. Dùng cơ chế sẵn có của Next `next/font/local` cho Inter, với tệp variable TTF được cấp phép hỗ trợ dấu tiếng Việt và system sans-serif dự phòng. Lưu kèm giấy phép. Cách này giữ build độc lập với mạng tải phông. Cơ chế `next/font/google` có thêm bước lấy tài nguyên từ mạng lúc build.
- Giữ Sidebar/Topbar và Radix Sheet cho điều hướng. Dùng Card, Button, Input, NativeSelect, DropdownMenu, DataTable, Dialog, Badge, Alert, Skeleton và Sonner đã có. Đồng bộ bộ lọc và phân trang hiện có về cùng variant, giữ semantics, query và điều kiện hiển thị. Dùng lại kiểu typography ở PageHeading và các đề mục phụ. Gỡ hiệu ứng trang trí dư thừa ở dashboard và panel xác thực.
- Tận dụng breakpoint hiện tại, cho thanh công cụ và tiêu đề xuống dòng có chủ đích, hạn chế chiều rộng con bằng `min-width: 0`, ngắt ID/token dài, và giới hạn cuộn ngang vào vùng chứa bảng khi cần. Kiểm tra bàn phím, tên truy cập, vùng bấm, focus khi mở/đóng component Radix và `prefers-reduced-motion`. [WCAG 2.2 về reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- Chart hiện chỉ có CSS token dự phòng. Ghi quy tắc dùng series trung tính hoặc thuộc palette thương hiệu, với nhãn và ký hiệu bổ trợ khi có chart. Áp dụng thiết kế cho các mẫu phân trang hiện hữu.

## Risks / Trade-offs

- Nét favicon có thể dính khi thu nhỏ → kiểm tra SVG, PNG và khung ICO ở kích thước thực 16 px trên tab sáng và tối.
- Kích thước chữ và Inter có thể đổi độ rộng nút, nhãn tiếng Việt và menu → kiểm tra tại 320 px, viewport phổ biến và hai phía breakpoint sidebar 900 px.
- Một số bề mặt dùng CSS riêng, đặc biệt form mạng xã hội, dòng thông báo và bảng chi tiết → kiểm tra chúng cùng biến thể shadcn và Sonner để bắt override hoặc màu cứng.
- Spec `localized-console` hiện mô tả `vi` và `en`, trong khi mã hiện tại chuyển hướng `/en` sang `/vi` → lấy routing hiện tại làm mốc hồi quy và ghi nhận sai lệch ngoài phạm vi change này.

## Migration Plan

Đưa SVG, icon, manifest, metadata và theme vào cùng bản build web. Giữ đường dẫn asset cũ để link đã lưu vẫn mở được. Nếu cần rollback, khôi phục bản web trước.
