# Manager Social · Brand guidelines

## Nhận diện

Manager Social thể hiện quản lý tài khoản tập trung, sự kết nối và an toàn. Mô tả tiếng Việt là “Quản lý thông tin trên các nền tảng”. Dấu hiệu chính tái dựng từ ảnh tham chiếu người dùng gửi, gồm ba quỹ đạo cân đối, một người dùng ở trung tâm và sáu nút người dùng xung quanh. Logo và tên Manager Social giữ nguyên khi dùng bố cục Horizon UI.

| Biến thể   | Tệp                                    | Cách dùng                               |
| ---------- | -------------------------------------- | --------------------------------------- |
| Chính      | `web/public/brand/logo-primary.svg`    | Nền trắng và bề mặt sáng                |
| Trắng      | `web/public/brand/logo-inverse.svg`    | Panel xanh đậm                          |
| Biểu tượng | `web/public/brand/logo-icon.svg`       | Không gian gọn, có tên sản phẩm kế bên  |
| Ngang      | `web/public/brand/logo-horizontal.svg` | Bố cục ngang rộng                       |
| Ứng dụng   | `web/public/brand/app-icon.svg`        | Kích thước nhỏ, nền xanh nằm trong icon |

Logo SVG có nền ngoài trong suốt. Giữ khoảng trống tối thiểu bằng một nửa đường kính nút ngoài. Không đổi tỉ lệ hoặc thêm hiệu ứng vào biểu tượng SVG. Logo ngang dùng chữ SVG với Inter và Arial dự phòng. Khi cần wordmark cố định hoàn toàn giữa các thiết bị, nên dùng tên sản phẩm dạng HTML cùng logo biểu tượng.

## Favicon và icon

`web/public/favicon.svg` dùng cùng hình với app icon. PNG 16×16, 32×32, 180×180, 192×192 và 512×512 được rasterize từ `web/public/brand/app-icon.svg` bằng Sharp đã có trong cây dependency. ICO chứa hai khung PNG 16 và 32 px. Metadata được khai báo ở layout ngôn ngữ, manifest nằm tại `web/public/manifest.webmanifest`.

## Màu và typography

Nguồn token là `web/src/app/shadcn.css`, ánh xạ qua `@theme inline` cho Tailwind. Dùng tên token theo vai trò trong component và CSS.

| Vai trò                          | Giá trị                         |
| -------------------------------- | ------------------------------- |
| Primary, hover, active           | `#1D4ED8`, `#1E40AF`, `#1E3A8A` |
| Primary light, subtle, muted     | `#60A5FA`, `#EFF6FF`, `#DBEAFE` |
| Background, surface              | `#FAFAFA`, `#FFFFFF`            |
| Foreground, secondary foreground | `#09090B`, `#52525B`            |
| Border, selected, focus          | `#E4E4E7`, `#EFF6FF`, `#1D4ED8` |
| Success, warning, error          | `#16A34A`, `#D97706`, `#DC2626` |

Theme tối dùng nền `#09090B`, bề mặt `#18181B`, chữ `#FAFAFA` và viền `#27272A`; điểm nhấn xanh sáng `#60A5FA`. Theme sáng mặc định. Topbar và sidebar dùng bề mặt sáng, viền nhẹ và bóng nhỏ. Mục điều hướng hiện tại dùng nền xanh coban và chữ tương phản. Trang xác thực dùng panel xanh coban trên desktop.

Màu trạng thái chỉ áp dụng cho phản hồi. Chữ xanh trên nền chọn dùng `#1E40AF`. Chữ trạng thái trên nền nhạt dùng token `--success-text`, `--warning-text` và `--destructive-text`. Nút chính dùng chữ trắng trên `#1D4ED8`. Text thường cần tỉ lệ tương phản tối thiểu 4,5:1, chỉ báo điều khiển thiết yếu cần 3:1. Viền phân nhóm `#E4E4E7` không dùng làm viền duy nhất để nhận diện input, input có token `#A1A1AA`.

Body dùng Inter cục bộ và system sans-serif dự phòng, cơ sở 14 px. Font Inter variable lấy từ Google Fonts, giấy phép SIL Open Font License nằm tại `web/src/app/fonts/OFL.txt`. Tiêu đề trang 24–28 px, đề mục 18–20 px và tiêu đề thẻ 14–16 px. Dùng nhịp khoảng cách 4, 8, 12, 16, 24, 32, 48 px và bo góc 8–12 px.

## Thành phần

Sidebar là thẻ bo góc có khoảng cách mép viewport, mục chọn dùng nền primary và chữ tương phản. Topbar sáng nổi, có ngữ cảnh trang, nút theme và menu tài khoản. Nội dung dùng thẻ trắng trên nền zinc nhạt. Biểu đồ đường và bảng trên tổng quan quản trị lấy bài đăng đã nhập. Dùng các variant hiện có của Button, Card, Input, DropdownMenu, Dialog, Badge và Alert. Ở kích thước hẹp, biểu mẫu và thanh công cụ xuống dòng, bảng cuộn trong vùng chứa của nó. Biểu đồ dùng token `--chart-1` đến `--chart-5`, kèm nhãn văn bản hoặc ký hiệu.

## Quyết định phạm vi

Thiết kế dùng tên Manager Social theo README. Cụm mô tả tiếng Việt hiện có vẫn xuất hiện ở sidebar và phần giới thiệu. Theme sáng là chế độ mặc định của sản phẩm.
