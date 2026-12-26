// Draws the app icons (original artwork: a yellow "7" on purple) without any dependency.

import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const SEVEN = [
  [0.28, 0.25],
  [0.72, 0.25],
  [0.72, 0.36],
  [0.5, 0.8],
  [0.38, 0.8],
  [0.58, 0.38],
  [0.28, 0.38],
];
const BG = [124, 58, 237];
const FG = [253, 224, 71];

function inside(x, y) {
  let c = false;
  for (let i = 0, j = SEVEN.length - 1; i < SEVEN.length; j = i++) {
    const [xi, yi] = SEVEN[i];
    const [xj, yj] = SEVEN[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      c = !c;
  }
  return c;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
}

function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const ss = 3;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let sy = 0; sy < ss; sy++)
        for (let sx = 0; sx < ss; sx++)
          if (
            inside((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size)
          )
            hit++;
      const t = hit / (ss * ss);
      for (let k = 0; k < 3; k++)
        raw[y * (size * 3 + 1) + 1 + x * 3 + k] = Math.round(
          BG[k] * (1 - t) + FG[k] * t,
        );
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [
  ["icon-192", 192],
  ["icon-512", 512],
  ["apple-touch-icon", 180],
])
  writeFileSync(`public/${name}.png`, png(size));
