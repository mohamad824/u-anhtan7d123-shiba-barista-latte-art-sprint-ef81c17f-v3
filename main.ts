import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 4);

function idx(x: number, y: number) { return (y * W + x) * 4; }
function clamp(v: number, a = 0, b = 255) { return v < a ? a : v > b ? b : v; }

function blend(x: number, y: number, r: number, g: number, b: number, a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = idx(x | 0, y | 0);
  const aa = a / 255;
  buf[i] = buf[i] * (1 - aa) + r * aa;
  buf[i + 1] = buf[i + 1] * (1 - aa) + g * aa;
  buf[i + 2] = buf[i + 2] * (1 - aa) + b * aa;
  buf[i + 3] = 255;
}

function fillRect(x0: number, y0: number, w: number, h: number, r: number, g: number, b: number, a = 255) {
  for (let y = Math.max(0, y0 | 0); y < Math.min(H, (y0 + h) | 0); y++) {
    for (let x = Math.max(0, x0 | 0); x < Math.min(W, (x0 + w) | 0); x++) {
      blend(x, y, r, g, b, a);
    }
  }
}

function fillCircle(cx: number, cy: number, rad: number, r: number, g: number, b: number, a = 255) {
  const r2 = rad * rad;
  for (let y = Math.max(0, (cy - rad) | 0); y <= Math.min(H - 1, (cy + rad) | 0); y++) {
    for (let x = Math.max(0, (cx - rad) | 0); x <= Math.min(W - 1, (cx + rad) | 0); x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r2) blend(x, y, r, g, b, a);
    }
  }
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, r: number, g: number, b: number, a = 255) {
  for (let y = Math.max(0, (cy - ry) | 0); y <= Math.min(H - 1, (cy + ry) | 0); y++) {
    for (let x = Math.max(0, (cx - rx) | 0); x <= Math.min(W - 1, (cx + rx) | 0); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) blend(x, y, r, g, b, a);
    }
  }
}

function line(x0: number, y0: number, x1: number, y1: number, thick: number, r: number, g: number, b: number, a = 255) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    fillCircle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick / 2, r, g, b, a);
  }
}

function bezier(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, thick: number, r: number, g: number, b: number, a = 255, n = 120) {
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
    const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
    line(px, py, x, y, thick, r, g, b, a);
    px = x; py = y;
  }
}

function vGrad(y0: number, y1: number, c0: [number, number, number], c1: [number, number, number]) {
  for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1 | 0); y++) {
    const t = (y - y0) / (y1 - y0);
    const r = c0[0] + (c1[0] - c0[0]) * t;
    const g = c0[1] + (c1[1] - c0[1]) * t;
    const b = c0[2] + (c1[2] - c0[2]) * t;
    for (let x = 0; x < W; x++) blend(x, y, r, g, b, 255);
  }
}

// Background
vGrad(0, 520, [252, 244, 232], [238, 226, 210]);
vGrad(520, 1024, [220, 198, 170], [190, 160, 130]);
fillRect(0, 560, W, 464, 205, 175, 145, 255);
for (let i = 0; i < 8; i++) {
  const x = 120 + i * 118;
  fillRect(x, 560, 4, 464, 175, 148, 120, 255);
}
fillRect(120, 180, 784, 260, 245, 250, 255, 220);
fillRect(132, 192, 760, 236, 190, 225, 250, 120);
for (let i = 0; i < 5; i++) {
  const x = 220 + i * 150;
  fillRect(x, 205, 110, 210, 255, 255, 255, 180);
  fillRect(x + 8, 213, 94, 194, 220, 235, 255, 120);
}

// Counter top
fillRect(0, 610, W, 40, 235, 225, 205, 255);
fillRect(0, 650, W, 12, 190, 165, 135, 255);

// Steam curls
for (let i = 0; i < 6; i++) {
  const x = 470 + i * 18;
  bezier(x, 500, x + 18, 450, x - 18, 390, x + 12, 330, 10, 240, 240, 245, 90, 80);
}

// Cup
fillEllipse(512, 650, 150, 55, 250, 248, 242, 255);
fillRect(362, 650, 300, 150, 248, 244, 238, 255);
fillEllipse(512, 800, 150, 55, 235, 228, 220, 255);
fillEllipse(512, 650, 125, 42, 120, 70, 35, 255);
fillEllipse(512, 648, 118, 38, 145, 90, 45, 255);
// handle
fillEllipse(680, 720, 42, 58, 245, 240, 232, 255);
fillEllipse(680, 720, 24, 38, 205, 175, 145, 255);

// Latte art heart/rosetta
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  fillEllipse(512 + Math.cos(a) * 34, 650 + Math.sin(a) * 16, 26, 14, 235, 210, 175, 150);
}
fillEllipse(512, 642, 40, 24, 250, 232, 205, 195);
fillEllipse(512, 638, 18, 11, 250, 235, 205, 190);

// Milk pitcher
fillRect(700, 360, 120, 230, 210, 215, 220, 255);
fillRect(700, 360, 120, 24, 180, 185, 190, 255);
fillEllipse(760, 360, 60, 20, 225, 230, 235, 255);
fillRect(720, 340, 80, 24, 170, 175, 182, 255);
// spout
fillRect(720, 570, 40, 30, 205, 210, 215, 255);
fillRect(700, 585, 70, 22, 205, 210, 215, 255);

// Stream
bezier(730, 595, 700, 620, 640, 625, 560, 645, 12, 245, 242, 235, 230, 60);
bezier(730, 595, 700, 620, 640, 625, 560, 645, 6, 255, 252, 248, 200, 60);

// Shiba body
fillEllipse(512, 470, 175, 205, 225, 150, 95, 255);
fillEllipse(512, 455, 130, 165, 245, 190, 140, 255);
// head
fillEllipse(512, 265, 195, 185, 230, 155, 100, 255);
// ears
fillEllipse(365, 145, 72, 95, 230, 155, 100, 255);
fillEllipse(659, 145, 72, 95, 230, 155, 100, 255);
fillEllipse(365, 150, 42, 62, 255, 190, 175, 255);
fillEllipse(659, 150, 42, 62, 255, 190, 175, 255);
// muzzle
fillEllipse(512, 305, 118, 92, 250, 235, 215, 255);
// eyes
fillEllipse(455, 235, 24, 28, 60, 45, 35, 255);
fillEllipse(569, 235, 24, 28, 60, 45, 35, 255);
fillEllipse(458, 228, 9, 11, 255, 255, 255, 255);
fillEllipse(572, 228, 9, 11, 255, 255, 255, 255);
// nose
fillEllipse(512, 282, 16, 12, 40, 30, 25, 255);
// tongue out
fillEllipse(512, 332, 28, 22, 235, 115, 125, 255);
fillEllipse(512, 324, 20, 12, 245, 140, 150, 255);
// cap
fillRect(330, 110, 364, 58, 70, 110, 170, 255);
fillEllipse(512, 110, 182, 42, 85, 130, 190, 255);
fillRect(360, 104, 304, 18, 255, 255, 255, 200);
// apron
fillRect(405, 405, 214, 185, 250, 248, 242, 255);
fillRect(405, 405, 214, 22, 210, 170, 130, 255);
fillRect(492, 427, 40, 140, 230, 210, 190, 255);
// whiskers
line(420, 290, 330, 275, 3, 80, 60, 45, 180);
line(420, 305, 325, 305, 3, 80, 60, 45, 180);
line(604, 290, 694, 275, 3, 80, 60, 45, 180);
line(604, 305, 699, 305, 3, 80, 60, 45, 180);
// fur details
for (let i = 0; i < 18; i++) {
  const x = 380 + (i * 37) % 260;
  const y = 200 + (i * 53) % 180;
  line(x, y, x + 12, y + 6, 2, 200, 130, 80, 100);
}
// soft shadow under shiba
fillEllipse(512, 595, 190, 45, 80, 55, 35, 70);

// highlight on pitcher
fillRect(712, 375, 18, 200, 255, 255, 255, 55);

// PNG encode
function crc32(data: Uint8Array) {
  let crc = -1;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return (crc ^ -1) >>> 0;
}
function chunk(type: string, data: Uint8Array) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, Buffer.from(data)])), 0);
  return Buffer.concat([len, t, Buffer.from(data), crcBuf]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    const j = y * (1 + W * 4) + 1 + x * 4;
    raw[j] = buf[i]; raw[j + 1] = buf[i + 1]; raw[j + 2] = buf[i + 2]; raw[j + 3] = buf[i + 3];
  }
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);
fs.mkdirSync("/output", { recursive: true });
fs.writeFileSync("/output/entry.png", png);
console.log("wrote", png.length);
