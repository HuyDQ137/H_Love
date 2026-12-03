import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createNoise3D } from "simplex-noise";
import { loadPhotoTextures, makeHeartSprite } from "./textureFactory.js";
import { ParticleText } from "./particleText.js";

export class LoveWorld {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.config = config;
    this.scene = new THREE.Scene();
    this.isMobile = matchMedia("(pointer: coarse)").matches || innerWidth < 768;
    this.isLowPower = this.isMobile || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    this.scene.fog = new THREE.FogExp2(config.colors.background, 0.038);
    this.camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 100);
    this.camera.position.set(0, 0, 15);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.isMobile ? 1.35 : 1.75));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(innerWidth, innerHeight),
      this.isLowPower ? 0.7 : 0.9,
      0.55,
      0.65,
    );
    this.composer.addPass(this.bloom);

    this.clock = new THREE.Clock();
    this.phase = "idle";
    this.sphereGroup = null;
    this.flyingGroup = null;
    this.photoMeshes = [];
    this.drag = { active: false, x: 0, y: 0, downX: 0, downY: 0, vx: 0, vy: 0 };
    this.noise3D = createNoise3D();
    this.onSphereClick = null;

    this.particleText = new ParticleText(this.scene, config.colors.primary);
    this.makeStarField();
    this.bindEvents();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  makeStarField() {
    const count = this.isLowPower ? 550 : 1300;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const radius = 14 + Math.random() * 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color: 0xffb4d7, size: 0.032, transparent: true, opacity: 0.55, depthWrite: false });
    this.stars = new THREE.Points(geometry, material);
    this.scene.add(this.stars);
  }

  async preload() {
    this.textures = await Promise.all(loadPhotoTextures(this.config.photos));
  }

  async playTextSequence(texts, onText) {
    this.phase = "text";
    for (const text of texts) {
      this.particleText.setText(text);
      onText?.(text);
      await this.wait(2600);
      this.particleText.scatter();
      await this.wait(900);
    }
  }

  showSphere() {
    this.clearPhotos();
    this.phase = "sphere";
    const portrait = innerWidth / innerHeight < 0.75;
    this.camera.position.set(0, 0, portrait ? 17.5 : this.isMobile ? 16 : 15);
    this.sphereGroup = new THREE.Group();
    this.sphereGroup.scale.setScalar(0.01);
    this.scene.add(this.sphereGroup);
    this.photoMeshes = [];

    const count = this.textures.length;
    const radius = portrait ? 3.85 : this.isMobile ? 4.35 : 4.9;
    const photoWidth = portrait ? 1.28 : 1.55;
    const photoHeight = portrait ? 1.62 : 1.95;
    const geometry = new THREE.PlaneGeometry(photoWidth, photoHeight);
    const frameGeometry = new THREE.PlaneGeometry(photoWidth + 0.13, photoHeight + 0.13);

    this.textures.forEach((texture, index) => {
      const y = 1 - (index / Math.max(1, count - 1)) * 2;
      const ringRadius = Math.sqrt(1 - y * y);
      const theta = Math.PI * (3 - Math.sqrt(5)) * index;
      const position = new THREE.Vector3(Math.cos(theta) * ringRadius, y, Math.sin(theta) * ringRadius).multiplyScalar(radius);

      const holder = new THREE.Group();
      holder.position.copy(position);
      holder.lookAt(0, 0, 0);
      holder.rotateY(Math.PI);

      const frameMaterial = new THREE.MeshBasicMaterial({ color: 0xff9bc8, transparent: true, opacity: 0.26, side: THREE.DoubleSide });
      const frame = new THREE.Mesh(frameGeometry, frameMaterial);
      frame.position.z = -0.02;
      holder.add(frame);

      const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.home = position.clone();
      mesh.userData.seed = Math.random() * 100;
      holder.add(mesh);
      this.sphereGroup.add(holder);
      this.photoMeshes.push(holder);
    });

    const heartGeometry = new THREE.BufferGeometry();
    const heartPositions = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i += 1) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(radius * (1.2 + Math.random() * 0.5));
      heartPositions.set([v.x, v.y, v.z], i * 3);
    }
    heartGeometry.setAttribute("position", new THREE.BufferAttribute(heartPositions, 3));
    const heartMaterial = new THREE.PointsMaterial({ map: makeHeartSprite(), size: 0.22, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
    this.sphereGroup.add(new THREE.Points(heartGeometry, heartMaterial));
  }

  explodeToFlying() {
    if (this.phase !== "sphere") return;
    this.phase = "exploding";
    this.photoMeshes.forEach((holder, index) => {
      const direction = holder.position.clone().normalize();
      holder.userData.velocity = direction.multiplyScalar(0.08 + Math.random() * 0.08);
      holder.userData.velocity.y += (Math.random() - 0.35) * 0.08;
      holder.userData.delay = index * 0.025;
    });
    setTimeout(() => this.showFlying(), 1500);
  }

  showFlying() {
    this.phase = "flying";
    this.scene.remove(this.sphereGroup);
    this.flyingGroup = new THREE.Group();
    this.scene.add(this.flyingGroup);
    this.photoMeshes = [];
    const geometry = new THREE.PlaneGeometry(this.isMobile ? 1.7 : 2.2, this.isMobile ? 2.14 : 2.75);

    this.textures.forEach((texture, index) => {
      const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geometry, material);
      const spread = this.isMobile ? 10 : 16;
      mesh.position.set((Math.random() - 0.5) * spread, -10 - Math.random() * 18, -4 + Math.random() * 10);
      mesh.rotation.z = (Math.random() - 0.5) * 0.28;
      mesh.userData = {
        speed: 0.025 + Math.random() * 0.025,
        phase: Math.random() * Math.PI * 2,
        baseX: mesh.position.x,
        seed: index * 0.31,
      };
      this.flyingGroup.add(mesh);
      this.photoMeshes.push(mesh);
    });
  }

  fadeOutPhotos() {
    this.phase = "ending";
  }

  clearPhotos() {
    [this.sphereGroup, this.flyingGroup].forEach((group) => {
      if (!group) return;
      group.traverse((object) => {
        object.geometry?.dispose?.();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose?.());
        }
      });
      this.scene.remove(group);
    });
    this.sphereGroup = null;
    this.flyingGroup = null;
    this.photoMeshes = [];
  }

  updateSphere(time) {
    if (!this.sphereGroup) return;
    this.sphereGroup.scale.lerp(new THREE.Vector3(1, 1, 1), 0.055);
    this.sphereGroup.rotation.y += 0.0018 + this.drag.vx;
    this.sphereGroup.rotation.x += this.drag.vy;
    this.drag.vx *= 0.93;
    this.drag.vy *= 0.93;
    this.sphereGroup.position.y = Math.sin(time * 0.7) * 0.1;
  }

  updateExplosion() {
    if (!this.sphereGroup) return;
    this.photoMeshes.forEach((holder) => {
      holder.position.add(holder.userData.velocity);
      holder.rotation.z += 0.012;
      holder.scale.multiplyScalar(0.992);
    });
  }

  updateFlying(time) {
    this.photoMeshes.forEach((mesh, index) => {
      mesh.position.y += mesh.userData.speed;
      mesh.position.x = mesh.userData.baseX + this.noise3D(mesh.userData.seed, time * 0.12, index) * 1.1;
      mesh.rotation.y = Math.sin(time * 0.35 + mesh.userData.phase) * 0.28;
      mesh.material.opacity = Math.min(0.88, mesh.material.opacity + 0.008);
      if (mesh.position.y > 11) {
        mesh.position.y = -11 - Math.random() * 5;
        mesh.userData.baseX = (Math.random() - 0.5) * 16;
      }
    });
    if (this.flyingGroup) this.flyingGroup.rotation.y = Math.sin(time * 0.12) * 0.08;
  }

  updateEnding() {
    this.photoMeshes.forEach((mesh) => {
      mesh.position.y += 0.09;
      mesh.material.opacity *= 0.95;
    });
  }

  animate() {
    const time = this.clock.getElapsedTime();
    this.stars.rotation.y = time * 0.004;
    this.stars.rotation.x = Math.sin(time * 0.04) * 0.05;
    this.particleText.update(time);
    if (this.phase === "sphere") this.updateSphere(time);
    if (this.phase === "exploding") this.updateExplosion();
    if (this.phase === "flying") this.updateFlying(time);
    if (this.phase === "ending") this.updateEnding();
    this.composer.render();
    requestAnimationFrame(this.animate);
  }

  bindEvents() {
    addEventListener("resize", () => {
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
      this.particleText.resize();
      this.renderer.setSize(innerWidth, innerHeight);
      this.composer.setSize(innerWidth, innerHeight);
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.isMobile ? 1.35 : 1.75));
    });

    this.canvas.addEventListener("pointerdown", (event) => {
      if (this.phase !== "sphere") return;
      this.drag.active = true;
      this.drag.x = event.clientX;
      this.drag.y = event.clientY;
      this.drag.downX = event.clientX;
      this.drag.downY = event.clientY;
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (!this.drag.active || this.phase !== "sphere") return;
      const dx = event.clientX - this.drag.x;
      const dy = event.clientY - this.drag.y;
      this.drag.vx = dx * 0.00045;
      this.drag.vy = dy * 0.00035;
      this.drag.x = event.clientX;
      this.drag.y = event.clientY;
    });
    this.canvas.addEventListener("pointerup", (event) => {
      if (!this.drag.active) return;
      const moved = Math.abs(event.clientX - this.drag.downX) + Math.abs(event.clientY - this.drag.downY);
      this.drag.active = false;
      if (moved < 8 && this.phase === "sphere") this.onSphereClick?.();
    });
    this.canvas.addEventListener("wheel", (event) => {
      if (this.phase !== "sphere") return;
      event.preventDefault();
      this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z + event.deltaY * 0.008, 10, 20);
    }, { passive: false });
  }

  wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
