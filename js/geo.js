// 공용 지오메트리 빌더와 색 팔레트
export const hash = (a, b = 0) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

export class Buf { // growable vertex buffer
  constructor(spec) { this.spec = spec; this.n = 0; this.cap = 4096; this.a = {}; for (const k in spec) this.a[k] = new spec[k][0](this.cap * spec[k][1]); this.idx = new Uint32Array(8192); this.ni = 0; }
  need(n, i) {
    if (this.n + n > this.cap) { while (this.n + n > this.cap) this.cap *= 2; for (const k in this.spec) { const o = this.a[k]; this.a[k] = new this.spec[k][0](this.cap * this.spec[k][1]); this.a[k].set(o); } }
    if (this.ni + i > this.idx.length) { let c = this.idx.length; while (this.ni + i > c) c *= 2; const o = this.idx; this.idx = new Uint32Array(c); this.idx.set(o); }
  }
  out(tr) { if (!this.ni) return null; const r = { attr: {}, index: this.idx.slice(0, this.ni) }; tr.push(r.index.buffer); for (const k in this.spec) { const v = this.a[k].slice(0, this.n * this.spec[k][1]); tr.push(v.buffer); r.attr[k] = [v, this.spec[k][1], this.spec[k][2]]; } return r; }
}
export const GSPEC = { position: [Float32Array, 3, false], normal: [Int8Array, 4, true], aC: [Uint8Array, 4, false] };
export const TSPEC = { position: [Float32Array, 3, false], normal: [Int8Array, 4, true], aS: [Uint8Array, 4, true] };
export const SSPEC = { position: [Float32Array, 3, false], normal: [Int8Array, 4, true], aK: [Uint8Array, 4, false] };
export const BSPEC = { position: [Float32Array, 3, false], normal: [Int8Array, 4, true], aUV: [Float32Array, 2, false], aK: [Uint8Array, 4, false], aD: [Uint8Array, 4, false], aM: [Uint8Array, 4, false] };

// ---- struct builder (flat faces, colour + texture layer)
export class Struct extends Buf {
  constructor() { super(SSPEC); }
  quad(a, b, c, d, col, layer) { // ccw seen from front
    this.need(4, 6); let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 1e-6) { vx = c[0] - a[0]; vy = c[1] - a[1]; vz = c[2] - a[2]; }
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 127 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l; const v = this.n; let q = 0;
    for (const p of [a, b, c, d]) { const i = this.n++; this.a.position[i * 3] = p[0]; this.a.position[i * 3 + 1] = p[1]; this.a.position[i * 3 + 2] = p[2]; this.a.normal[i * 4] = nx; this.a.normal[i * 4 + 1] = ny; this.a.normal[i * 4 + 2] = nz; this.a.aK[i * 4] = col[0]; this.a.aK[i * 4 + 1] = col[1]; this.a.aK[i * 4 + 2] = col[2]; this.a.aK[i * 4 + 3] = layer; }
    const I = this.idx; I[this.ni++] = v; I[this.ni++] = v + 1; I[this.ni++] = v + 2; I[this.ni++] = v; I[this.ni++] = v + 2; I[this.ni++] = v + 3;
  }
  // oriented box: centre (x,z), base y, half sizes along dir (dx,dz) and perpendicular
  box(x, y, z, hx, h, hz, a, col, layer, top = true, bot = false, tcol = null, tl = null) {
    const c = Math.cos(a), s = Math.sin(a), P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];
    const p = [P(-hx, 0, hz), P(hx, 0, hz), P(hx, 0, -hz), P(-hx, 0, -hz)], q = [P(-hx, h, hz), P(hx, h, hz), P(hx, h, -hz), P(-hx, h, -hz)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(p[i], p[j], q[j], q[i], col, layer); }
    if (top) this.quad(q[0], q[1], q[2], q[3], tcol || col, tl ?? layer); if (bot) this.quad(p[3], p[2], p[1], p[0], col, layer);
  }
}
export const CONC = [176, 174, 168], CONCD = [140, 139, 134], ROCK = [150, 140, 126];

export const PAL = {
  house: [[196, 178, 150], [214, 204, 188], [186, 170, 156], [226, 220, 208], [176, 150, 130], [205, 196, 170], [188, 192, 190], [214, 190, 164]],
  villa: [[168, 98, 74], [176, 108, 82], [152, 88, 70], [206, 196, 180], [190, 184, 176], [222, 214, 200], [182, 130, 100], [148, 142, 138], [214, 206, 196], [196, 160, 128]],
  com: [[206, 202, 194], [186, 186, 184], [224, 220, 210], [160, 158, 156], [206, 188, 164], [148, 120, 104], [120, 122, 126], [214, 206, 200], [176, 160, 140], [232, 230, 226], [96, 98, 104], [196, 172, 150]],
  apt: [[236, 232, 224], [230, 224, 212], [240, 238, 234], [226, 216, 202], [222, 224, 226], [238, 230, 216]],
  band: [[196, 150, 110], [120, 146, 170], [150, 130, 118], [108, 118, 130], [176, 164, 140], [94, 128, 150], [160, 110, 90], [128, 150, 130]],
  office: [[120, 130, 138], [160, 164, 166], [90, 100, 110], [186, 184, 178], [140, 150, 158], [104, 110, 112]],
  ind: [[200, 206, 208], [150, 176, 200], [206, 200, 186], [176, 186, 190], [120, 150, 180], [214, 214, 210], [160, 180, 170]],
  pub: [[206, 190, 166], [190, 130, 104], [220, 214, 200], [186, 170, 150], [226, 222, 214]],
  gam: [[126, 188, 214], [240, 176, 160], [250, 214, 140], [156, 206, 180], [236, 150, 140], [180, 170, 214], [244, 232, 200], [120, 170, 200], [250, 190, 120], [200, 226, 232], [236, 200, 214], [140, 200, 200]],
  roof: [[74, 128, 92], [84, 140, 100], [66, 116, 88], [96, 148, 108], [150, 152, 150], [168, 166, 160], [130, 132, 134], [80, 132, 96], [176, 170, 160], [110, 140, 150]],
  tile: [[176, 84, 58], [58, 92, 140], [70, 76, 84], [150, 70, 54], [92, 98, 104], [60, 110, 120]],
};
export const pick = (a, h) => a[Math.min(a.length - 1, h * a.length | 0)];
