# Tư liệu hình ảnh

| Tệp trong `src/assets/` | Nguồn |
| --- | --- |
| `logo.webp` | [Logo TA Nature](https://tanature.vn/LogoTA/LogoVerticalNoDescription.png) |
| `bac-ha.webp`, `tram-tra.webp` | Ảnh sản phẩm trên [gian hàng TA Nature](https://tanature.vn/marketplace/ta-nature), đã tách nền (`references/mint.jpg`, `references/tree.jpg`) |
| `vuon.webp` | Ảnh vườn trong [bài viết Bảo An Farm của HTX Gò Nổi](https://thaoduocxanhgonoi.com/cau-chuyen-san-pham-ocop-bao-an-farm/) |
| `label.webp` | Nhãn chai 3D, xem bên dưới |
| `poster.webp`, `sa-java.webp` | Chụp từ chính cảnh 3D bằng `scripts/poster.mjs` |
| `shade.webp` | Bóng lá trên tường, làm mờ từ `references/citronella.png` (ảnh tạo bằng AI ở bản 1) |

Chai, bệ, lá sả và nhánh sả trên màn mở là hình học 3D dựng bằng mã, không dùng ảnh AI.

## Nhãn chai Sả Java

Ảnh chai xịt 10 ml trên gian hàng (`references/java.jpg`) quá nhỏ để đọc nhãn. `scripts/assets.mjs` ghép lại theo đúng bố cục của ảnh đó:

- Logo Tinh Dầu Diệp Anh, dấu OCOP ba sao và hình bó sả cắt từ ảnh hộp Sả Java 20 ml (`references/spray2.webp`), đã kéo thẳng.
- Tên hợp tác xã và địa chỉ gõ lại theo hộp Tràm trà (`references/tree.jpg`). Không đưa số điện thoại lên nhãn.

Đây là nhãn minh họa để diễn tập, chưa phải tệp in. Nên thay bằng tệp nhãn gốc của nhà sản xuất khi có.
