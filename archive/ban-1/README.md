# Tinh dầu TA Nature

Bản diễn tập riêng trên một trang, dựng bằng React, Vite và Three.js. Dữ liệu mẫu trong `src/products.js`. Không có kết nối tới API hoặc website đang hoạt động.

## Mở bản demo

Mở **[dist/index.html](dist/index.html)** bằng Chrome hoặc Edge. Bạn có thể chép riêng tệp này sang máy trình chiếu và mở khi mất mạng. Trên điện thoại, cần mở bằng trình duyệt cho phép JavaScript chạy trong tệp HTML cục bộ. Trình xem trước của ứng dụng quản lý tệp có thể chặn JavaScript.

## Duyệt giao diện

[Xem ảnh động từ lúc tải đến trang chủ](preview/mo-huong.webp) trong trình duyệt. Bản xem trước tự lặp lại. Để tự chạm, mở tệp HTML ở trên.

Khi mới mở, chai xuất hiện cùng [thanh tải](preview/loading.png). Trang chuẩn bị ảnh và phông chữ cục bộ. Có thể chạm chai hoặc chọn **Bỏ qua** ngay. Nút **Mở hương lại** bắt đầu thẳng lượt mới, bỏ qua hiệu ứng tải ban đầu.

| Thiết bị mô phỏng | Màn mở | Toàn trang | Thẻ Tràm trà |
| --- | --- | --- | --- |
| Máy tính 1440 × 900 | [Mở ảnh](preview/desktop-intro.png) | [Mở ảnh](preview/desktop-page.png) | [Mở ảnh](preview/desktop-detail.png) |
| Điện thoại 390 × 844 | [Mở ảnh](preview/mobile-intro.png) | [Mở ảnh](preview/mobile-page.png) | [Mở ảnh](preview/mobile-detail.png) |

## Diễn tập 60 giây

- **0–10 giây** Giới thiệu TA Nature và chai xịt Sả Java 10 ml.
- **10–25 giây** Chạm chai theo ba mốc **Mở nắp**, **Xịt nhẹ** và **Tỏa hương**. Dừng một nhịp giữa các lần chạm. Khi xuất hiện dấu tích, chờ khoảng hai giây để chai nâng lên và đáp xuống ở trang chủ.
- **25–40 giây** Đọc slogan, bấm **Khám phá tinh dầu** và chọn thẻ **Tràm trà**.
- **40–55 giây** Cuộn đến phần nguồn gốc để giới thiệu HTX Gò Nổi và vai trò của TA Nature.
- **55–60 giây** Đọc tagline và bấm **Mở hương lại**.

Có thể dùng nút bên dưới chai hoặc phím Tab và Enter. Tải lại trang sẽ đưa tiến trình về 0/3. Khi thiết bị bật giảm chuyển động, trang vào thẳng nội dung chính. Nút ở chân trang cho phép thử lại ba lần chạm mà không chạy hiệu ứng chuyển động. Khi thiếu WebGL 2, trang tự dùng hiệu ứng CSS.

## Phát triển và kiểm thử

Dự án đã được kiểm tra với Node.js 24 và Chrome trên Windows. Dùng `npm ci` khi cài mới. Trong PowerShell có thể dùng `npm.cmd` nếu máy chặn tập lệnh `npm.ps1`.

- `npm run dev` mở máy chủ phát triển Vite tại đường dẫn gốc `/`.
- `npm run build` tạo lại bản HTML độc lập.
- `npm test` mở tệp đã build bằng Chrome qua Playwright, tắt mạng, chạy thử các tương tác và ghi lại ảnh trong `preview/`. Cần có Chrome trên máy.
- `npm run preview` chạy thử bản build trên máy cục bộ.
- `node tests/preview.mjs` ghi lại các khung hình trong Chrome từ bản build và xuất ảnh động WebP.

## Tư liệu và giới hạn

- Logo và ảnh sản phẩm lấy từ [gian hàng TA Nature](https://tanature.vn/marketplace/ta-nature). Thông tin HTX và mã lô chỉ áp dụng cho [Tràm trà 10 ml](https://tanature.vn/marketplace/p/tinh-dau-tea-tree-tram-tra-10ml). Mô tả mùi là lời giới thiệu mẫu để duyệt.
- Ảnh vườn trong phần nguồn gốc lấy từ [bài viết Bảo An Farm của HTX Gò Nổi](https://thaoduocxanhgonoi.com/cau-chuyen-san-pham-ocop-bao-an-farm/).
- Chưa có tệp GLB hoặc ảnh ba chai được nhắc trong brief. Màn mở sử dụng bản dựng ảnh chai xịt Sả Java theo ảnh gian hàng với lớp nhãn từ ảnh gốc. Chữ nhỏ bị giới hạn bởi độ phân giải ảnh. Nền thung lũng là tranh minh họa tạo bằng AI. [Tư liệu hình ảnh và prompt](ARTWORK.md).
- Cần thử trên máy chiếu và điện thoại thực tế trước buổi diễn tập, nhất là độ nét nhãn và khả năng mở HTML từ bộ nhớ máy.
