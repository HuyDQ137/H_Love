// Đây là tệp duy nhất bạn cần sửa để cá nhân hóa món quà.
// Ảnh nên dùng WebP/JPG và đặt trong thư mục public/photos.
// Nhạc MP3 đặt trong public/music, ví dụ: /music/our-song.mp3.

export const giftConfig = {
  pageTitle: "Món Quà Nhỏ",
  heroTitle: "Dành riêng cho em",
  heroSubtitle: "Có vài điều muốn chia sẻ.",

  openingTexts: [
    "Gửi đến em",
    "Một món quà nhỏ",
    "Từ trái tim anh ♥",
  ],

  // Để trống, website sẽ tự tạo 12 ảnh mẫu. Thay bằng đường dẫn ảnh thật:
  // photos: ["/photos/01.webp", "/photos/02.webp", ...]
  photos: [
    "/photos/1.webp",
    "/photos/2.webp",
    "/photos/3.webp",
    "/photos/4.webp",
    "/photos/5.webp",
    "/photos/6.webp",
    "/photos/7.webp",
    "/photos/8.webp",
    "/photos/9.webp",
    "/photos/10.webp",
    "/photos/11.webp",
    "/photos/12.webp",
    "/photos/13.webp",
    "/photos/14.webp",
    "/photos/15.webp",
  ],

  // Để trống nếu chưa có nhạc.
  music: "/music/So1TheGioi.mp3",
  musicVolume: 0.55,

  letter: {
    heading: "Một lá thư dành cho em",
    text: `Gửi cô gái đặc biệt,

Chả biết nói gì nên gửi thư chúc thi tốt nhé, học hành cố gắng ngủ sớm ha để có người nhắn nhắc a dậy sáng mai nữa.

Anh chỉ nhắn nhủ thế thui xong giờ anh đi ngủ đây hihi. Dự án tối nay làm xong ùi ♥♥♥`,
    photo: "",
    caption: "Nhân ngày bình thường như bao ngày khác ♥",
    signature: "Chú voi con ♥",
  },

  colors: {
    primary: "#ff5ca8",
    secondary: "#ffb7d8",
    glow: "#ff2f92",
    background: "#07020a",
  },
};
