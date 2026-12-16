# Manager Social · Brand guidelines

## Nhận diện

Manager Social thể hiện quản lý tài khoản tập trung, sự kết nối và an toàn. Mô tả tiếng Việt là “Quản lý thông tin trên các nền tảng”. Dấu hiệu chính tái dựng từ ảnh tham chiếu người dùng gửi, gồm ba quỹ đạo cân đối, một người dùng ở trung tâm và sáu nút người dùng xung quanh.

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

| Vai trò                              | Giá trị                                    |
| ------------------------------------ | ------------------------------------------ |
| Primary, hover, active               | `#0866FF`, `#0052D9`, `#1D4ED8`            |
| Primary light, subtle, muted         | `#60A5FA`, `#EFF6FF`, `#DBEAFE`            |
| Background, surface                  | `#F0F2F5`, `#FFFFFF`                       |
| Foreground, secondary foreground     | `#1C1E21`, `#65676B`                       |
| Border, selected, focus              | `#E4E6EB`, `#E7F3FF`, `#0866FF`            |
| Success, warning, error, information | `#16A34A`, `#D97706`, `#DC2626`, `#0866FF` |

Màu trạng thái chỉ áp dụng cho phản hồi. Chữ xanh trên nền chọn dùng `#0052D9`. Chữ trạng thái trên nền nhạt dùng token `--success-text`, `--warning-text` và `--destructive-text`. Nút chính dùng chữ trắng trên `#0866FF`. Text thường cần tỉ lệ tương phản tối thiểu 4,5:1, chỉ báo điều khiển thiết yếu cần 3:1. Viền phân nhóm `#E4E6EB` không dùng làm viền duy nhất để nhận diện input, input có token `#848892`.

Body dùng Inter cục bộ và system sans-serif dự phòng, cơ sở 14 px. Font Inter variable lấy từ Google Fonts, giấy phép SIL Open Font License nằm tại `web/src/app/fonts/OFL.txt`. Tiêu đề trang 24–28 px, đề mục 18–20 px và tiêu đề thẻ 14–16 px. Dùng nhịp khoảng cách 4, 8, 12, 16, 24, 32, 48 px và bo góc 8–12 px.

## Thành phần

Sidebar trắng, mục đang chọn có nền xanh nhạt và chữ xanh đậm. Topbar xanh dùng chữ trắng và vòng focus trắng. Nội dung dùng card trắng trên nền trung tính. Dùng các variant hiện có của Button, Card, Input, DropdownMenu, Dialog, Badge và Alert. Ở kích thước hẹp, biểu mẫu và thanh công cụ xuống dòng, bảng cuộn trong vùng chứa của nó. Chart về sau dùng token `--chart-1` đến `--chart-5`, kèm nhãn văn bản hoặc ký hiệu để phân biệt series.

## Quyết định phạm vi

Thiết kế dùng tên Manager Social theo README. Cụm mô tả tiếng Việt hiện có vẫn xuất hiện ở sidebar và phần giới thiệu. Theme sáng là chế độ mặc định của sản phẩm.
