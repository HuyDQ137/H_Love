import * as THREE from "three";

const palette = [
  ["#35102f", "#ff76b8"],
  ["#1a163d", "#b48cff"],
  ["#3c1326", "#ff9bbf"],
  ["#172d3b", "#8de1ff"],
  ["#331c12", "#ffc98b"],
  ["#22233f", "#9fa8ff"],
];

export function makePlaceholderTexture(index, label = "Kỷ niệm") {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  const [dark, light] = palette[index % palette.length];

  const gradient = ctx.createLinearGradient(0, 0, 640, 800);
  gradient.addColorStop(0, dark);
  gradient.addColorStop(1, "#09050d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 640, 800);

  for (let i = 0; i < 24; i += 1) {
    const x = (Math.sin(i * 92.1 + index) * 0.5 + 0.5) * 640;
    const y = (Math.cos(i * 47.7 + index) * 0.5 + 0.5) * 800;
    const radius = 2 + (i % 4);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `${light}${i % 2 ? "88" : "44"}`;
    ctx.fill();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = light;
  ctx.shadowColor = light;
  ctx.shadowBlur = 32;
  ctx.font = "88px serif";
  ctx.fillText("♥", 320, 385);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,.9)";
  ctx.font = "600 30px sans-serif";
  ctx.fillText(label, 320, 500);
  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.font = "22px sans-serif";
  ctx.fillText(String(index + 1).padStart(2, "0"), 320, 542);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

export function loadPhotoTextures(urls, count = 12) {
  const loader = new THREE.TextureLoader();
  const total = Math.max(urls.length, count);

  return Array.from({ length: total }, (_, index) => {
    const url = urls[index];
    if (!url) return Promise.resolve(makePlaceholderTexture(index));

    return new Promise((resolve) => {
      loader.load(
        url,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.minFilter = THREE.LinearFilter;
          resolve(texture);
        },
        undefined,
        () => resolve(makePlaceholderTexture(index)),
      );
    });
  });
}

export function makeHeartSprite(color = "#ff77b7") {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.translate(64, 66);
  ctx.scale(2.2, 2.2);
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-3, 9, -22, -1, -22, -13);
  ctx.bezierCurveTo(-22, -25, -7, -29, 0, -18);
  ctx.bezierCurveTo(7, -29, 22, -25, 22, -13);
  ctx.bezierCurveTo(22, -1, 3, 9, 0, 14);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
