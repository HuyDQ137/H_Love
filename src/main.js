import "./styles.css";
import { giftConfig as rawGiftConfig } from "./config.js";
import { LoveWorld } from "./visuals/loveWorld.js";

// Đường dẫn trong config có thể bắt đầu bằng `/`. Khi deploy tại
// https://huydq137.github.io/H_Love/, hàm này tự thêm base `/H_Love/`.
function resolvePublicAsset(path) {
  if (!path || /^(?:https?:|data:|blob:)/i.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\.?\//, "")}`;
}

const giftConfig = {
  ...rawGiftConfig,
  photos: rawGiftConfig.photos.map(resolvePublicAsset),
  music: resolvePublicAsset(rawGiftConfig.music),
  letter: {
    ...rawGiftConfig.letter,
    photo: resolvePublicAsset(rawGiftConfig.letter.photo),
  },
};

const $ = (selector) => document.querySelector(selector);
const elements = {
  loading: $("#loading"),
  intro: $("#intro"),
  heroTitle: $("#heroTitle"),
  heroSubtitle: $("#heroSubtitle"),
  holdButton: $("#holdButton"),
  holdProgress: $("#holdProgress"),
  soundButton: $("#soundButton"),
  sceneHint: $("#sceneHint"),
  nextButton: $("#nextButton"),
  letterStage: $("#letterStage"),
  envelope: $("#envelope"),
  letterModal: $("#letterModal"),
  closeLetter: $("#closeLetter"),
  letterHeading: $("#letterHeading"),
  letterText: $("#letterText"),
  letterPhotoWrap: $("#letterPhotoWrap"),
  letterPhoto: $("#letterPhoto"),
  letterCaption: $("#letterCaption"),
  letterSignature: $("#letterSignature"),
  toast: $("#toast"),
};

document.title = giftConfig.pageTitle;
document.documentElement.style.setProperty("--pink", giftConfig.colors.primary);
document.documentElement.style.setProperty("--pink-soft", giftConfig.colors.secondary);
elements.heroTitle.textContent = giftConfig.heroTitle;
elements.heroSubtitle.textContent = giftConfig.heroSubtitle;
elements.letterHeading.textContent = giftConfig.letter.heading;
elements.letterSignature.textContent = giftConfig.letter.signature;

const world = new LoveWorld($("#scene"), giftConfig);
let hasStarted = false;
let sphereClickCount = 0;
let toastTimer;
let typewriterRun = 0;

const music = giftConfig.music ? new Audio(giftConfig.music) : null;
if (music) {
  music.loop = true;
  music.volume = giftConfig.musicVolume;
  music.preload = "auto";
}

function showToast(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  toastTimer = setTimeout(() => { elements.toast.hidden = true; }, 2600);
}

async function toggleMusic(forcePlay) {
  if (!music) {
    showToast("Hãy thêm đường dẫn nhạc trong src/config.js");
    return;
  }

  const shouldPlay = forcePlay ?? music.paused;
  if (shouldPlay) {
    try {
      await music.play();
      elements.soundButton.setAttribute("aria-pressed", "true");
    } catch {
      elements.soundButton.setAttribute("aria-pressed", "false");
      showToast("Chạm biểu tượng nhạc để phát");
    }
  } else {
    music.pause();
    elements.soundButton.setAttribute("aria-pressed", "false");
  }
}

elements.soundButton.addEventListener("click", () => toggleMusic());

function setHint(message, duration = 0) {
  elements.sceneHint.textContent = message;
  elements.sceneHint.hidden = !message;
  if (duration) setTimeout(() => { elements.sceneHint.hidden = true; }, duration);
}

async function startExperience() {
  if (hasStarted) return;
  hasStarted = true;
  toggleMusic(true);
  elements.intro.classList.add("is-leaving");
  setTimeout(() => { elements.intro.hidden = true; }, 700);

  await world.playTextSequence(giftConfig.openingTexts, (text) => {
    setHint(text, 1300);
  });

  setHint("Chạm và kéo để xoay quả cầu");
  world.showSphere();
  world.onSphereClick = handleSphereClick;
}

function handleSphereClick() {
  sphereClickCount += 1;
  if (sphereClickCount === 1) {
    world.camera.position.z = Math.max(10.8, world.camera.position.z - 3.2);
    setHint("Chạm lần nữa để giải phóng những kỷ niệm");
    return;
  }

  setHint("");
  world.onSphereClick = null;
  world.explodeToFlying();
  setTimeout(() => {
    setHint("Những khoảnh khắc vẫn luôn ở quanh ta", 3000);
    elements.nextButton.textContent = "Mở lá thư";
    elements.nextButton.hidden = false;
  }, 1900);
}

elements.nextButton.addEventListener("click", () => {
  elements.nextButton.hidden = true;
  setHint("");
  world.fadeOutPhotos();
  setTimeout(() => { elements.letterStage.hidden = false; }, 650);
});

async function typeLetter(text) {
  const run = ++typewriterRun;
  elements.letterText.textContent = "";
  elements.letterText.classList.remove("is-complete");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    elements.letterText.textContent = text;
  } else {
    for (const char of text) {
      if (run !== typewriterRun) return;
      elements.letterText.textContent += char;
      const delay = char === "\n" ? 160 : /[.,!?]/.test(char) ? 85 : 24;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  elements.letterText.classList.add("is-complete");
  if (giftConfig.letter.photo) {
    elements.letterPhoto.src = giftConfig.letter.photo;
    elements.letterCaption.textContent = giftConfig.letter.caption;
    elements.letterPhotoWrap.hidden = false;
  }
}

elements.envelope.addEventListener("click", () => {
  elements.letterStage.hidden = true;
  elements.letterModal.hidden = false;
  typeLetter(giftConfig.letter.text);
});

elements.closeLetter.addEventListener("click", () => {
  typewriterRun += 1;
  elements.letterModal.hidden = true;
  elements.letterStage.hidden = false;
});

elements.letterModal.addEventListener("click", (event) => {
  if (event.target !== elements.letterModal) return;
  elements.closeLetter.click();
});

function bindHoldToStart() {
  const circumference = 214;
  const holdDuration = 950;
  let startTime = 0;
  let frame = 0;
  let holding = false;

  const reset = () => {
    holding = false;
    cancelAnimationFrame(frame);
    elements.holdButton.classList.remove("is-holding");
    elements.holdProgress.style.strokeDashoffset = circumference;
  };

  const tick = (time) => {
    if (!holding) return;
    const progress = Math.min(1, (time - startTime) / holdDuration);
    elements.holdProgress.style.strokeDashoffset = String(circumference * (1 - progress));
    if (progress >= 1) {
      reset();
      startExperience();
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  elements.holdButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    holding = true;
    startTime = performance.now();
    elements.holdButton.classList.add("is-holding");
    frame = requestAnimationFrame(tick);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((name) => {
    elements.holdButton.addEventListener(name, reset);
  });
  elements.holdButton.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && !event.repeat) startExperience();
  });
}

async function boot() {
  bindHoldToStart();
  try {
    await world.preload();
  } catch (error) {
    console.warn("Không thể tải một số ảnh, website sẽ dùng ảnh mẫu.", error);
  }
  setTimeout(() => elements.loading.classList.add("is-hidden"), 250);
  setTimeout(() => { elements.loading.hidden = true; }, 900);
}

boot();
