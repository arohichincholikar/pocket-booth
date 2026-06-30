const landing = document.getElementById("landing");
const booth = document.getElementById("booth");
const editor = document.getElementById("editor");
const enterBtn = document.getElementById("enterBtn");
const captureBtn = document.getElementById("captureBtn");
const retakeBtn = document.getElementById("retakeBtn");
const continueBtn = document.getElementById("continueBtn");
const backBtn = document.getElementById("backBtn");
const downloadBtn = document.getElementById("downloadBtn");
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const countdown = document.getElementById("countdown");
const miniStrip = document.getElementById("miniStrip");
const photoStrip = document.getElementById("photoStrip");
const storyCanvas = document.querySelector(".story-canvas");
const captionInput = document.getElementById("captionInput");
const wallpaperButtons = document.querySelectorAll(".wallpaper-option");
const stickerButtons = document.querySelectorAll(".sticker-option");
let photos = [];
let stickerImages = [];
let currentWallpaper = "assets/backgrounds/stripes.png";

const MAX_PHOTOS = 4;

function showScreen(screen) {
  document.querySelectorAll(".screen").forEach(s => {
    s.classList.remove("active");
  });

  screen.classList.add("active");
}

async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    video.srcObject = stream;
  } catch (error) {
    alert("Camera access was blocked. Please allow camera permission.");
    console.error(error);
  }
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runCountdown() {
  for (let i = 3; i > 0; i--) {
    countdown.textContent = i;
    await wait(700);
  }

  countdown.textContent = "📸";
  await wait(300);
  countdown.textContent = "";
}

async function takePhoto() {
  if (photos.length >= MAX_PHOTOS) return;

  await runCountdown();

  const ctx = canvas.getContext("2d");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  photos.push(canvas.toDataURL("image/png"));

  renderMiniStrip();

  if (photos.length === MAX_PHOTOS) {
    captureBtn.textContent = "strip full!";
  }
}

function renderMiniStrip() {
  miniStrip.innerHTML = "";

  photos.forEach(photo => {
    const img = document.createElement("img");
    img.src = photo;
    miniStrip.appendChild(img);
  });
}

function applyWallpaper(imagePath) {
  currentWallpaper = imagePath;
  storyCanvas.style.background = `url("${imagePath}") center / cover no-repeat`;
}

function renderPhotoStrip() {
  photoStrip.innerHTML = "";

  document.querySelectorAll(".png-sticker").forEach(sticker => {
    sticker.remove();
  });

  photos.forEach(photo => {
    const img = document.createElement("img");
    img.src = photo;
    photoStrip.appendChild(img);
  });

  const caption = document.createElement("div");
  caption.className = "caption";
  caption.textContent = captionInput.value || "Pocket Booth ✦";
  photoStrip.appendChild(caption);
  stickerImages.forEach((item, index) => {
  const sticker = document.createElement("img");
  sticker.className = "png-sticker";
  sticker.src = item.src;
  sticker.dataset.index = index;
  sticker.style.left = `${item.x}px`;
  sticker.style.top = `${item.y}px`;
  sticker.style.width = `${item.size}px`;
  storyCanvas.appendChild(sticker);
  makeStickerDraggable(sticker);
});
}

function addImageSticker(imagePath) {
  if (stickerImages.length >= 6) {
    alert("Maximum 6 stickers for now!");
    return;
  }

  const positions = [
    { x: 58, y: 150 },
    { x: 250, y: 210 },
    { x: 65, y: 470 },
    { x: 260, y: 520 },
    { x: 45, y: 300 },
    { x: 270, y: 370 }
  ];

  const pos = positions[stickerImages.length];

  stickerImages.push({
    src: imagePath,
    x: pos.x,
    y: pos.y,
    size: 54
  });

  renderPhotoStrip();
}

function makeStickerDraggable(sticker) {
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let originalX = 0;
  let originalY = 0;

  sticker.addEventListener("pointerdown", e => {
    isDragging = true;

    const index = Number(sticker.dataset.index);
    startX = e.clientX;
    startY = e.clientY;
    originalX = stickerImages[index].x;
    originalY = stickerImages[index].y;

    sticker.setPointerCapture(e.pointerId);
    sticker.style.cursor = "grabbing";
  });

  sticker.addEventListener("pointermove", e => {
    if (!isDragging) return;

    const index = Number(sticker.dataset.index);
    const rect = storyCanvas.getBoundingClientRect();

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    let newX = originalX + dx;
    let newY = originalY + dy;

    newX = Math.max(0, Math.min(newX, rect.width - sticker.offsetWidth));
    newY = Math.max(0, Math.min(newY, rect.height - sticker.offsetHeight));

    stickerImages[index].x = newX;
    stickerImages[index].y = newY;

    sticker.style.left = `${newX}px`;
    sticker.style.top = `${newY}px`;
  });

  sticker.addEventListener("pointerup", e => {
    isDragging = false;
    sticker.releasePointerCapture(e.pointerId);
    sticker.style.cursor = "grab";
  });
}

function resetPhotos() {
  photos = [];
  stickerImages = [];
  miniStrip.innerHTML = "";
  captureBtn.textContent = "take photo";
}

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = src;
  });
}

function drawImageCover(ctx, img, x, y, w, h) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;

  let sx, sy, sw, sh;

  if (imgRatio > boxRatio) {
    sh = img.height;
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
    sy = 0;
  } else {
    sw = img.width;
    sh = img.width / boxRatio;
    sx = 0;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

async function downloadStrip() {
  const exportCanvas = document.createElement("canvas");
  const ctx = exportCanvas.getContext("2d");

  exportCanvas.width = 1080;
  exportCanvas.height = 1920;

  const storyRect = storyCanvas.getBoundingClientRect();
  const stripRect = photoStrip.getBoundingClientRect();

  const scaleX = exportCanvas.width / storyRect.width;
  const scaleY = exportCanvas.height / storyRect.height;

  // wallpaper
  const bg = await loadImage(currentWallpaper);
  drawImageCover(ctx, bg, 0, 0, exportCanvas.width, exportCanvas.height);

  // stickers
  for (const item of stickerImages) {
    const sticker = await loadImage(item.src);

    ctx.drawImage(
      sticker,
      item.x * scaleX,
      item.y * scaleY,
      item.size * scaleX,
      item.size * scaleX
    );
  }

  // strip exact DOM position
  const stripX = (stripRect.left - storyRect.left) * scaleX;
  const stripY = (stripRect.top - storyRect.top) * scaleY;
  const stripW = stripRect.width * scaleX;
  const stripH = stripRect.height * scaleY;

  ctx.fillStyle = "#050505";
  ctx.fillRect(stripX, stripY, stripW, stripH);

  const stripStyles = getComputedStyle(photoStrip);
  const padding = parseFloat(stripStyles.paddingTop) * scaleY;
  const gap = parseFloat(stripStyles.gap) * scaleY;

  const photoElements = photoStrip.querySelectorAll("img");

  for (let i = 0; i < photoElements.length; i++) {
    const img = await loadImage(photoElements[i].src);
    const rect = photoElements[i].getBoundingClientRect();

    const x = (rect.left - storyRect.left) * scaleX;
    const y = (rect.top - storyRect.top) * scaleY;
    const w = rect.width * scaleX;
    const h = rect.height * scaleY;

    ctx.filter = "grayscale(1) contrast(1.18) brightness(0.96)";
    drawImageCover(ctx, img, x, y, w, h);
    ctx.filter = "none";
  }

  const link = document.createElement("a");
  link.download = "pocket-booth-story.png";
  link.href = exportCanvas.toDataURL("image/png");
  link.click();
}

enterBtn.addEventListener("click", async () => {
  showScreen(booth);
  await startCamera();
});

captureBtn.addEventListener("click", takePhoto);

retakeBtn.addEventListener("click", resetPhotos);

continueBtn.addEventListener("click", () => {
  if (photos.length === 0) {
    alert("Take at least one photo first!");
    return;
  }

  showScreen(editor);
  applyWallpaper(currentWallpaper);
  renderPhotoStrip();
});

backBtn.addEventListener("click", () => {
  showScreen(booth);
});

captionInput.addEventListener("input", renderPhotoStrip);

wallpaperButtons.forEach(button => {
  button.addEventListener("click", () => {
    wallpaperButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");

    applyWallpaper(button.dataset.wallpaper);
  });
});

stickerButtons.forEach(button => {
  button.addEventListener("click", () => {
    addImageSticker(button.dataset.stickerImg);
  });
});

downloadBtn.addEventListener("click", downloadStrip);

applyWallpaper(currentWallpaper);