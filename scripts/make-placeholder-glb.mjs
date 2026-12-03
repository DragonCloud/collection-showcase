// 產生館內預設 3D 占位模型（完全由程式幾何生成，無任何版權疑慮）：
//   public/models/placeholder-medal.glb  極簡通用獎牌（凹面圓牌 + 浮雕環 + 吊環），銅色金屬材質
//   public/models/placeholder-card.glb   可旋轉的照片卡（正面材質名為 photo，前端載入後把該件照片貼上去）
// 用法：npm run make:placeholders（產物已提交在倉庫內，平常不必重跑）
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/models');

// ---------- 小工具 ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 依頂點法線修正三角形繞序（逆時針為正面） */
function fixWinding(prim) {
  const { positions: P, normals: N, indices: I } = prim;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]];
    const pa = P.slice(a * 3, a * 3 + 3);
    const face = cross(sub(P.slice(b * 3, b * 3 + 3), pa), sub(P.slice(c * 3, c * 3 + 3), pa));
    const n = [0, 1, 2].map((k) => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
    if (dot(face, n) < 0) {
      I[t + 1] = c;
      I[t + 2] = b;
    }
  }
  return prim;
}

function newPrim() {
  return { positions: [], normals: [], uvs: [], indices: [] };
}

/** 旋轉成形（繞 Z 軸），profile 為 [r, z] 點列，每段各自計算法線以保留稜角 */
function lathe(prim, profile, segments = 96) {
  for (let s = 0; s < profile.length - 1; s++) {
    const [r0, z0] = profile[s];
    const [r1, z1] = profile[s + 1];
    let nr = -(z1 - z0);
    let nz = r1 - r0;
    const len = Math.hypot(nr, nz) || 1;
    nr /= len;
    nz /= len;
    const base = prim.positions.length / 3;
    for (let j = 0; j <= segments; j++) {
      const th = (j / segments) * Math.PI * 2;
      const c = Math.cos(th);
      const si = Math.sin(th);
      for (const [r, z] of [[r0, z0], [r1, z1]]) {
        prim.positions.push(r * c, r * si, z);
        prim.normals.push(nr * c, nr * si, nz);
        prim.uvs.push(0.5 + 0.5 * r * c, 0.5 - 0.5 * r * si);
      }
    }
    for (let j = 0; j < segments; j++) {
      const a = base + j * 2;
      const b = a + 1;
      const c2 = a + 3;
      const d = a + 2;
      prim.indices.push(a, b, c2, a, c2, d);
    }
  }
}

/** 圓環 */
function torus(prim, { R, r, center = [0, 0, 0], major = 96, minor = 16 }) {
  const base = prim.positions.length / 3;
  for (let i = 0; i <= major; i++) {
    const u = (i / major) * Math.PI * 2;
    for (let j = 0; j <= minor; j++) {
      const v = (j / minor) * Math.PI * 2;
      const nx = Math.cos(v) * Math.cos(u);
      const ny = Math.cos(v) * Math.sin(u);
      const nz = Math.sin(v);
      prim.positions.push(center[0] + R * Math.cos(u) + r * nx, center[1] + R * Math.sin(u) + r * ny, center[2] + r * nz);
      prim.normals.push(nx, ny, nz);
      prim.uvs.push(i / major, j / minor);
    }
  }
  for (let i = 0; i < major; i++) {
    for (let j = 0; j < minor; j++) {
      const a = base + i * (minor + 1) + j;
      const b = a + minor + 1;
      prim.indices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
}

/** 長方體的一個面 */
function quad(prim, corners, normal, uvs) {
  const base = prim.positions.length / 3;
  corners.forEach((p, k) => {
    prim.positions.push(...p);
    prim.normals.push(...normal);
    prim.uvs.push(...uvs[k]);
  });
  prim.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/** 1×1 白色 PNG（照片卡的預設貼圖槽，前端會換成該件照片） */
function whitePng() {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.from([0, 255, 255, 255]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- GLB 打包 ----------
function buildGlb({ name, primitives, materials, images = [], textures = [] }) {
  const bufs = [];
  let offset = 0;
  const bufferViews = [];
  const accessors = [];
  const pad4 = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);
  const addView = (buf, target) => {
    const padded = pad4(buf);
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, ...(target ? { target } : {}) });
    bufs.push(padded);
    offset += padded.length;
    return bufferViews.length - 1;
  };
  const addAccessor = (arr, type, componentType, target, withMinMax) => {
    const typed = componentType === 5126 ? new Float32Array(arr) : new Uint16Array(arr);
    const view = addView(Buffer.from(typed.buffer), target);
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type];
    const acc = { bufferView: view, componentType, count: arr.length / size, type };
    if (withMinMax) {
      const min = Array(size).fill(Infinity);
      const max = Array(size).fill(-Infinity);
      for (let i = 0; i < arr.length; i++) {
        min[i % size] = Math.min(min[i % size], arr[i]);
        max[i % size] = Math.max(max[i % size], arr[i]);
      }
      acc.min = min;
      acc.max = max;
    }
    accessors.push(acc);
    return accessors.length - 1;
  };

  const gltfPrims = primitives.map(({ prim, material }) => {
    fixWinding(prim);
    const round = (a) => a.map((v) => Math.round(v * 1e5) / 1e5);
    return {
      attributes: {
        POSITION: addAccessor(round(prim.positions), 'VEC3', 5126, 34962, true),
        NORMAL: addAccessor(prim.normals, 'VEC3', 5126, 34962),
        TEXCOORD_0: addAccessor(prim.uvs, 'VEC2', 5126, 34962),
      },
      indices: addAccessor(prim.indices, 'SCALAR', 5123, 34963),
      material,
    };
  });
  const gltfImages = images.map((png) => ({ bufferView: addView(png), mimeType: 'image/png' }));

  const json = {
    asset: { version: '2.0', generator: 'collection-showcase make-placeholder-glb', copyright: 'CC0 – procedurally generated placeholder' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name }],
    meshes: [{ name, primitives: gltfPrims }],
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: offset }],
    ...(gltfImages.length ? { images: gltfImages, samplers: [{ magFilter: 9729, minFilter: 9987 }], textures } : {}),
  };
  for (const { prim } of primitives) if (prim.positions.length / 3 > 65535) throw new Error('頂點數超過 uint16 上限');

  let jsonBuf = Buffer.from(JSON.stringify(json));
  if (jsonBuf.length % 4) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(4 - (jsonBuf.length % 4), 0x20)]);
  const bin = Buffer.concat(bufs);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(jsonBuf.length, 0);
  jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(bin.length, 0);
  bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jh, jsonBuf, bh, bin]);
}

// ---------- 1) 通用獎牌 ----------
function makeMedal() {
  const body = newPrim();
  const T = 0.05; // 半厚
  lathe(body, [
    [0, T * 0.9], [0.7, T * 0.9], // 正面凹面
    [0.74, T * 1.7], [0.93, T * 1.7], // 外框
    [1.0, T], [1.0, -T], // 側邊
    [0.93, -T * 1.7], [0.74, -T * 1.7],
    [0.7, -T * 0.9], [0, -T * 0.9], // 背面
  ]);
  const relief = newPrim();
  torus(relief, { R: 0.5, r: 0.022, center: [0, 0, T * 0.9] });
  torus(relief, { R: 0.5, r: 0.022, center: [0, 0, -T * 0.9] });
  torus(relief, { R: 0.3, r: 0.014, center: [0, 0, T * 0.9], major: 64, minor: 10 });
  torus(relief, { R: 0.3, r: 0.014, center: [0, 0, -T * 0.9], major: 64, minor: 10 });
  const loop = newPrim();
  torus(loop, { R: 0.12, r: 0.035, center: [0, 1.1, 0], major: 48, minor: 12 });

  const bronze = { name: 'bronze', pbrMetallicRoughness: { baseColorFactor: [0.74, 0.53, 0.33, 1], metallicFactor: 1, roughnessFactor: 0.38 } };
  const gold = { name: 'gold-relief', pbrMetallicRoughness: { baseColorFactor: [0.86, 0.72, 0.45, 1], metallicFactor: 1, roughnessFactor: 0.25 } };
  return buildGlb({
    name: 'placeholder-medal',
    primitives: [
      { prim: body, material: 0 },
      { prim: relief, material: 1 },
      { prim: loop, material: 0 },
    ],
    materials: [bronze, gold],
  });
}

// ---------- 2) 照片卡 ----------
function makeCard() {
  const W = 0.5;
  const H = 0.5;
  const D = 0.015;
  const front = newPrim();
  quad(front, [[-W, H, D], [-W, -H, D], [W, -H, D], [W, H, D]], [0, 0, 1], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  const rest = newPrim();
  quad(rest, [[W, H, -D], [W, -H, -D], [-W, -H, -D], [-W, H, -D]], [0, 0, -1], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  quad(rest, [[-W, H, -D], [-W, H, D], [W, H, D], [W, H, -D]], [0, 1, 0], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  quad(rest, [[-W, -H, D], [-W, -H, -D], [W, -H, -D], [W, -H, D]], [0, -1, 0], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  quad(rest, [[W, H, D], [W, -H, D], [W, -H, -D], [W, H, -D]], [1, 0, 0], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  quad(rest, [[-W, H, -D], [-W, -H, -D], [-W, -H, D], [-W, H, D]], [-1, 0, 0], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  return buildGlb({
    name: 'placeholder-card',
    primitives: [
      { prim: front, material: 0 },
      { prim: rest, material: 1 },
    ],
    materials: [
      { name: 'photo', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.6 } },
      { name: 'paper', pbrMetallicRoughness: { baseColorFactor: [0.93, 0.9, 0.84, 1], metallicFactor: 0, roughnessFactor: 0.9 } },
    ],
    images: [whitePng()],
    textures: [{ source: 0, sampler: 0 }],
  });
}

fs.mkdirSync(OUT, { recursive: true });
for (const [file, buf] of [['placeholder-medal.glb', makeMedal()], ['placeholder-card.glb', makeCard()]]) {
  fs.writeFileSync(path.join(OUT, file), buf);
  console.log(`✔ public/models/${file}  ${(buf.length / 1024).toFixed(1)} KB`);
}
