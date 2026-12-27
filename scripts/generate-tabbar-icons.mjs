// 生成 tabBar 占位图标（81x81 RGBA PNG，透明背景），无第三方依赖
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const SIZE = 81;
const GRAY = [156, 163, 175];
const BLUE = [31, 111, 235];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function createCanvas() {
  const pixels = new Uint8Array(SIZE * SIZE * 4); // RGBA, 默认全透明
  const set = (x, y, color) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) return;
    const i = (py * SIZE + px) * 4;
    pixels[i] = color[0];
    pixels[i + 1] = color[1];
    pixels[i + 2] = color[2];
    pixels[i + 3] = 255;
  };
  const clear = (x, y) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) return;
    pixels.fill(0, (py * SIZE + px) * 4, (py * SIZE + px) * 4 + 4);
  };
  const rect = (x0, y0, x1, y1, color) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, color);
  };
  const clearRect = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) clear(x, y);
  };
  const polygon = (points, color) => {
    let minY = SIZE;
    let maxY = 0;
    for (const [, y] of points) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const nodes = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y) {
          nodes.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
        }
      }
      nodes.sort((a, b) => a - b);
      for (let k = 0; k + 1 < nodes.length; k += 2) {
        for (let x = Math.ceil(nodes[k]); x <= Math.floor(nodes[k + 1]); x++) set(x, y, color);
      }
    }
  };
  const clearCircle = (cx, cy, r) => {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) clear(x, y);
      }
    }
  };
  const circle = (cx, cy, r, color) => {
    for (let y = Math.round(cy - r); y <= Math.round(cy + r); y++) {
      for (let x = Math.round(cx - r); x <= Math.round(cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, color);
      }
    }
  };
  return { pixels, rect, clearRect, polygon, clearCircle, circle };
}

function encodePng(pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  const stride = SIZE * 4;
  const raw = Buffer.alloc((stride + 1) * SIZE);
  for (let y = 0; y < SIZE; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(pixels.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function drawHome(color) {
  const c = createCanvas();
  // 屋顶
  c.polygon(
    [
      [40.5, 10],
      [74, 40],
      [66, 40],
      [40.5, 20],
      [15, 40],
      [7, 40],
    ],
    color,
  );
  // 墙体与门
  c.rect(18, 38, 63, 70, color);
  c.clearRect(37, 52, 44, 70);
  return c.pixels;
}

function drawTag(color) {
  const c = createCanvas();
  c.polygon(
    [
      [10, 14],
      [48, 14],
      [72, 40.5],
      [48, 67],
      [10, 67],
    ],
    color,
  );
  c.clearCircle(30, 40, 7);
  return c.pixels;
}

function drawMine(color) {
  const c = createCanvas();
  c.circle(40.5, 28, 13, color);
  c.polygon(
    [
      [13, 71],
      [19, 53],
      [30, 45],
      [51, 45],
      [62, 53],
      [68, 71],
    ],
    color,
  );
  return c.pixels;
}

mkdirSync("src/assets", { recursive: true });
const icons = {
  "tab-home": drawHome(GRAY),
  "tab-home-active": drawHome(BLUE),
  "tab-tags": drawTag(GRAY),
  "tab-tags-active": drawTag(BLUE),
  "tab-mine": drawMine(GRAY),
  "tab-mine-active": drawMine(BLUE),
};
for (const [name, pixels] of Object.entries(icons)) {
  writeFileSync(`src/assets/${name}.png`, encodePng(pixels));
}
console.log("generated tabbar icons");
