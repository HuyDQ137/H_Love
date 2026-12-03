import * as THREE from "three";

function sampleText(text, maxPoints) {
  const canvas = document.createElement("canvas");
  const width = 1200;
  const height = 360;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const fontSize = text.length > 18 ? 104 : text.length > 12 ? 132 : 162;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "white";
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2);

  const pixels = ctx.getImageData(0, 0, width, height).data;
  const candidates = [];
  const step = 4;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (pixels[(y * width + x) * 4 + 3] > 100) candidates.push([x, y]);
    }
  }

  const points = [];
  const stride = Math.max(1, Math.floor(candidates.length / maxPoints));
  for (let i = 0; i < candidates.length && points.length < maxPoints; i += stride) {
    const [x, y] = candidates[i];
    points.push(new THREE.Vector3((x - width / 2) / 82, (height / 2 - y) / 82, 0));
  }
  return points;
}

export class ParticleText {
  constructor(scene, color) {
    this.scene = scene;
    this.isMobile = matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
    this.count = this.isMobile ? 1250 : 2800;
    this.positions = new Float32Array(this.count * 3);
    this.targets = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    this.active = false;
    this.opacity = 0;

    for (let i = 0; i < this.count; i += 1) {
      const i3 = i * 3;
      this.positions[i3] = (Math.random() - 0.5) * 24;
      this.positions[i3 + 1] = (Math.random() - 0.5) * 16;
      this.positions[i3 + 2] = (Math.random() - 0.5) * 16;
      this.targets[i3] = this.positions[i3];
      this.targets[i3 + 1] = this.positions[i3 + 1];
      this.targets[i3 + 2] = this.positions[i3 + 2];
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.material = new THREE.PointsMaterial({
      color,
      size: this.isMobile ? 0.072 : 0.052,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.resize();
    this.scene.add(this.points);
  }

  resize() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const scale = aspect < 0.7 ? 0.48 : aspect < 1 ? 0.66 : aspect < 1.35 ? 0.82 : 1;
    this.points.scale.setScalar(scale);
    this.material.size = this.isMobile ? 0.072 / Math.max(scale, 0.55) : 0.052;
  }

  setText(text) {
    const sampled = sampleText(text, this.count);
    for (let i = 0; i < this.count; i += 1) {
      const i3 = i * 3;
      const point = sampled[i % sampled.length];
      const duplicate = i >= sampled.length;
      this.targets[i3] = point.x + (duplicate ? (Math.random() - 0.5) * 0.035 : 0);
      this.targets[i3 + 1] = point.y + (duplicate ? (Math.random() - 0.5) * 0.035 : 0);
      this.targets[i3 + 2] = (Math.random() - 0.5) * 0.08;
    }
    this.opacity = 1;
    this.active = true;
  }

  scatter() {
    for (let i = 0; i < this.count; i += 1) {
      const i3 = i * 3;
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.05 + Math.random() * 0.12;
      this.velocities[i3] = Math.cos(angle) * speed;
      this.velocities[i3 + 1] = Math.sin(angle) * speed;
      this.velocities[i3 + 2] = (Math.random() - 0.5) * speed;
    }
    this.active = false;
    this.opacity = 0;
  }

  update(time) {
    const array = this.geometry.attributes.position.array;
    for (let i = 0; i < this.count; i += 1) {
      const i3 = i * 3;
      if (this.active) {
        array[i3] += (this.targets[i3] - array[i3]) * 0.075;
        array[i3 + 1] += (this.targets[i3 + 1] - array[i3 + 1]) * 0.075;
        array[i3 + 2] += (this.targets[i3 + 2] - array[i3 + 2]) * 0.075;
        array[i3 + 1] += Math.sin(time * 1.7 + i * 0.05) * 0.0008;
      } else {
        array[i3] += this.velocities[i3];
        array[i3 + 1] += this.velocities[i3 + 1];
        array[i3 + 2] += this.velocities[i3 + 2];
      }
    }
    this.material.opacity += (this.opacity - this.material.opacity) * 0.05;
    this.geometry.attributes.position.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }
}
