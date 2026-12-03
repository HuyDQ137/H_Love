# H Love — website quà tặng 3D

Website cá nhân dạng trải nghiệm: chữ tạo từ hạt → quả cầu ảnh 3D → ảnh bay → phong bì và lá thư.

## Cá nhân hóa nội dung

Mở `src/config.js` và thay:

- `heroTitle`, `heroSubtitle`: tiêu đề màn đầu.
- `openingTexts`: các câu chữ tạo bởi hạt.
- `photos`: danh sách ảnh trong `public/photos`.
- `music`: đường dẫn tệp MP3 trong `public/music`.
- `letter`: tiêu đề, nội dung, ảnh và chữ ký lá thư.

Ví dụ:

```js
photos: [
  "/photos/1.webp",
  "/photos/2.webp",
  "/photos/3.webp",
  "/photos/4.webp",
  "/photos/5.webp",
  "/photos/6.webp",
],
music: "/music/So1TheGioi.mp3",
letter: {
  heading: "Gửi em",
  text: "Nội dung lá thư...",
  photo: "/photos/letter.webp",
  caption: "Chúng ta ♥",
  signature: "Thương em",
}
```

Nếu `photos` để trống, website tự sinh 12 ảnh mẫu để bạn xem bố cục. Nếu `music` để trống, trang vẫn chạy nhưng không phát nhạc.

## Yêu cầu

- Node.js 18 trở lên.
- Trình duyệt hỗ trợ WebGL (Chrome, Edge, Safari hoặc Firefox phiên bản mới).

## Chạy local

```bash
npm install
npm run dev
```

Sau đó mở địa chỉ Vite hiển thị trong terminal, thường là `http://localhost:5173`.

## Build bản tĩnh

```bash
npm run build
```

Kết quả nằm trong thư mục `dist`.

## Deploy lên GitHub Pages

Dự án đã có workflow `.github/workflows/deploy.yml`. Mỗi lần mã nguồn được
push lên nhánh `main`, GitHub Actions sẽ tự cài dependencies, build và deploy.

Trên GitHub, mở **Settings → Pages** và đặt **Source** thành **GitHub Actions**.
Sau khi workflow hoàn tất, website có địa chỉ:

```text
https://huydq137.github.io/H_Love/
```

## Tối ưu ảnh

- Nên dùng WebP hoặc JPG.
- Kích thước hợp lý: khoảng 900 × 1200 px.
- Mỗi ảnh nên dưới 500 KB để điện thoại tải nhanh.
- Từ 10–15 ảnh cho quả cầu đẹp và vẫn nhẹ.
