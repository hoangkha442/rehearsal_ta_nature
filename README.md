# Tinh dầu TA Nature

Bản diễn tập một trang, dựng bằng React, Vite và Three.js. Dữ liệu mẫu nằm trong `src/products.js`. Không kết nối API hay website đang hoạt động.

## Mở bản demo

Mở **[dist/index.html](dist/index.html)** bằng Chrome hoặc Edge. Đây là một tệp duy nhất (khoảng 2,3 MB), chép sang máy khác và chạy được khi mất mạng.

## Diễn tập 60 giây

- **0–10 giây** Mở trang, giới thiệu TA Nature và chai xịt Sả Java 10 ml.
- **10–25 giây** Chạm chậm ba lần: chai nghiêng và lóe sáng, nắp nhấc ra và đầu xịt xoay sang bên, rồi đầu xịt nhấn xuống và sương nước tỏa ra. Xịt xong nắp tự đậy lại. Chạm ở đâu quanh chai cũng được.
- **25–40 giây** Đọc slogan, bấm **Khám phá tinh dầu**, chọn **Tràm trà**.
- **40–55 giây** Cuộn đến nguồn gốc, giới thiệu HTX và vai trò của TA Nature.
- **55–60 giây** Đọc tagline, bấm **Mở hương lại**.

## Mã nguồn

| Tệp | Nội dung |
| --- | --- |
| `src/scene/bottle.js` | Chai 3D: thủy tinh nâu, nhãn, cổ xoáy, đầu xịt, nắp trong |
| `src/scene/plants.js` | Lá sả và nhánh sả |
| `src/scene/spray.js` | Tia xịt: từng giọt nước và lớp sương mịn |
| `src/scene/index.js` | Ánh sáng, máy quay, thời lượng các nhịp chạm (`RELEASE`, `TRAVEL`) |
| `src/Stage.jsx` | Đặt chai 3D vào khung `.slot` của CSS, chuyển sang ảnh tĩnh khi không có WebGL |
| `src/Wisp.jsx` | Giọt sương trong thẻ đang chọn |
| `src/main.jsx`, `src/style.css` | Nội dung trang và giao diện |

Muốn đổi vị trí hoặc cỡ chai, chỉ cần sửa `.slot` trong `src/style.css`. Cảnh 3D tự khớp theo.

## Lệnh

- `npm run dev` chạy khi phát triển, `npm run build` tạo lại `dist/index.html`.
- `npm test` mở bản đã build bằng Chrome khi ngắt mạng, chạy thử toàn bộ tương tác và lưu ảnh vào `preview/`.
- `npm run poster` chụp lại ảnh tĩnh sau khi sửa cảnh 3D. `npm run assets` cắt lại ảnh sản phẩm và nhãn.

## Cần biết trước buổi diễn tập

- Nhãn trên chai 3D được ghép lại từ ảnh bao bì Sả Java và chữ gõ lại, xem [ARTWORK.md](ARTWORK.md). Cần khách đối chiếu với nhãn in thật.
- Mô tả mùi là lời mẫu để duyệt.
- Cần thử trên máy chiếu và điện thoại thật.
- Bản trước được giữ nguyên trong `archive/ban-1/`.
