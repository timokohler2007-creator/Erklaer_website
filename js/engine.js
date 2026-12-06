/* =====================================================================
   Wurfspiel – Firmware-Nachbau fuer den Browser-Simulator
   Vertiefungsarbeit Timo Kohler (2026)
   Enthaelt die Spiellogik des Main-ESP (ESP32-C6) und den Display-Code
   (ELECROW CrowPanel 7") 1:1 nachgebaut. Erstellt mit Hilfe von KI (Claude).
   Wird von js/site.js benutzt. Nichts hier muss angepasst werden.
   ===================================================================== */
// ---- 01_gfx.js ----
// =====================================================================
//  GRUNDLAGEN: Zeit, Hilfsfunktionen, Pixelfont (Font0), Framebuffer ("lcd"), QR-Code
// =====================================================================

// ---------- Zeit (austauschbar fuer Tests) ----------
let clockFn = () => performance.now();
let t0 = clockFn();
function millis() { return Math.floor(clockFn() - t0); }
function setClock(fn) { clockFn = fn; t0 = clockFn(); }

// ---------- Hilfsfunktionen ----------
const constrain = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const idiv = (a, b) => Math.trunc(a / b);                 // C++-Ganzzahldivision
const randomInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo));   // random(lo, hi): hi exklusiv

// ---------- 5x7-Pixelfont "Font0" (ASCII 32..126), 5 Spalten je Zeichen, Bit0 = oberste Zeile ----------
const FONT5X7 = [
  0x00,0x00,0x00,0x00,0x00, 0x00,0x00,0x5F,0x00,0x00, 0x00,0x07,0x00,0x07,0x00, 0x14,0x7F,0x14,0x7F,0x14,
  0x24,0x2A,0x7F,0x2A,0x12, 0x23,0x13,0x08,0x64,0x62, 0x36,0x49,0x56,0x20,0x50, 0x00,0x08,0x07,0x03,0x00,
  0x00,0x1C,0x22,0x41,0x00, 0x00,0x41,0x22,0x1C,0x00, 0x2A,0x1C,0x7F,0x1C,0x2A, 0x08,0x08,0x3E,0x08,0x08,
  0x00,0x80,0x70,0x30,0x00, 0x08,0x08,0x08,0x08,0x08, 0x00,0x00,0x60,0x60,0x00, 0x20,0x10,0x08,0x04,0x02,
  0x3E,0x51,0x49,0x45,0x3E, 0x00,0x42,0x7F,0x40,0x00, 0x72,0x49,0x49,0x49,0x46, 0x21,0x41,0x49,0x4D,0x33,
  0x18,0x14,0x12,0x7F,0x10, 0x27,0x45,0x45,0x45,0x39, 0x3C,0x4A,0x49,0x49,0x31, 0x41,0x21,0x11,0x09,0x07,
  0x36,0x49,0x49,0x49,0x36, 0x46,0x49,0x49,0x29,0x1E, 0x00,0x00,0x14,0x00,0x00, 0x00,0x40,0x34,0x00,0x00,
  0x00,0x08,0x14,0x22,0x41, 0x14,0x14,0x14,0x14,0x14, 0x00,0x41,0x22,0x14,0x08, 0x02,0x01,0x59,0x09,0x06,
  0x3E,0x41,0x5D,0x59,0x4E, 0x7C,0x12,0x11,0x12,0x7C, 0x7F,0x49,0x49,0x49,0x36, 0x3E,0x41,0x41,0x41,0x22,
  0x7F,0x41,0x41,0x41,0x3E, 0x7F,0x49,0x49,0x49,0x41, 0x7F,0x09,0x09,0x09,0x01, 0x3E,0x41,0x41,0x51,0x73,
  0x7F,0x08,0x08,0x08,0x7F, 0x00,0x41,0x7F,0x41,0x00, 0x20,0x40,0x41,0x3F,0x01, 0x7F,0x08,0x14,0x22,0x41,
  0x7F,0x40,0x40,0x40,0x40, 0x7F,0x02,0x1C,0x02,0x7F, 0x7F,0x04,0x08,0x10,0x7F, 0x3E,0x41,0x41,0x41,0x3E,
  0x7F,0x09,0x09,0x09,0x06, 0x3E,0x41,0x51,0x21,0x5E, 0x7F,0x09,0x19,0x29,0x46, 0x26,0x49,0x49,0x49,0x32,
  0x03,0x01,0x7F,0x01,0x03, 0x3F,0x40,0x40,0x40,0x3F, 0x1F,0x20,0x40,0x20,0x1F, 0x3F,0x40,0x38,0x40,0x3F,
  0x63,0x14,0x08,0x14,0x63, 0x03,0x04,0x78,0x04,0x03, 0x61,0x59,0x49,0x4D,0x43, 0x00,0x7F,0x41,0x41,0x00,
  0x02,0x04,0x08,0x10,0x20, 0x00,0x41,0x41,0x7F,0x00, 0x04,0x02,0x01,0x02,0x04, 0x40,0x40,0x40,0x40,0x40,
  0x00,0x03,0x07,0x08,0x00, 0x20,0x54,0x54,0x78,0x40, 0x7F,0x28,0x44,0x44,0x38, 0x38,0x44,0x44,0x44,0x28,
  0x38,0x44,0x44,0x28,0x7F, 0x38,0x54,0x54,0x54,0x18, 0x00,0x08,0x7E,0x09,0x02, 0x18,0xA4,0xA4,0x9C,0x78,
  0x7F,0x08,0x04,0x04,0x78, 0x00,0x44,0x7D,0x40,0x00, 0x20,0x40,0x40,0x3D,0x00, 0x7F,0x10,0x28,0x44,0x00,
  0x00,0x41,0x7F,0x40,0x00, 0x7C,0x04,0x78,0x04,0x78, 0x7C,0x08,0x04,0x04,0x78, 0x38,0x44,0x44,0x44,0x38,
  0xFC,0x18,0x24,0x24,0x18, 0x18,0x24,0x24,0x18,0xFC, 0x7C,0x08,0x04,0x04,0x08, 0x48,0x54,0x54,0x54,0x24,
  0x04,0x04,0x3F,0x44,0x24, 0x3C,0x40,0x40,0x20,0x7C, 0x1C,0x20,0x40,0x20,0x1C, 0x3C,0x40,0x30,0x40,0x3C,
  0x44,0x28,0x10,0x28,0x44, 0x4C,0x90,0x90,0x90,0x7C, 0x44,0x64,0x54,0x4C,0x44, 0x00,0x08,0x36,0x41,0x00,
  0x00,0x00,0x77,0x00,0x00, 0x00,0x41,0x36,0x08,0x00, 0x02,0x01,0x02,0x04,0x02
];

// ---------- RGB565 -> RGBA8888 (wie auf dem echten Panel) ----------
const LUT565 = new Uint32Array(65536);
for (let c = 0; c < 65536; c++) {
  const r5 = (c >> 11) & 31, g6 = (c >> 5) & 63, b5 = c & 31;
  const r = (r5 << 3) | (r5 >> 2), g = (g6 << 2) | (g6 >> 4), b = (b5 << 3) | (b5 >> 2);
  LUT565[c] = ((0xFF << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
const rgb565 = (r, g, b) => (((r & 0xF8) << 8) | ((g & 0xFC) << 3) | (b >> 3));
const TFT_WHITE = 0xFFFF, TFT_BLACK = 0x0000;

// =====================================================================
//  QR-CODE (Byte-Modus, Fehlerkorrektur L, Version 1..40) - nach dem Standard / Nayuki-Algorithmus
//  LovyanGFX waehlt die Version automatisch (Parameter = Mindestversion), ebenso hier.
// =====================================================================
const QR = (function () {
  const ECC_PER_BLOCK = [-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  const NUM_BLOCKS    = [-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25];

  function rawModules(ver) {
    let r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const na = Math.floor(ver / 7) + 2;
      r -= (25 * na - 10) * na - 55;
      if (ver >= 7) r -= 36;
    }
    return r;
  }
  const dataCodewords = ver => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];

  function rsMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z;
  }
  function rsDivisor(degree) {
    const res = new Array(degree).fill(0); res[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < res.length; j++) { res[j] = rsMul(res[j], root); if (j + 1 < res.length) res[j] ^= res[j + 1]; }
      root = rsMul(root, 0x02);
    }
    return res;
  }
  function rsRemainder(data, div) {
    const res = div.map(() => 0);
    for (const b of data) {
      const f = b ^ res.shift(); res.push(0);
      div.forEach((c, i) => { res[i] ^= rsMul(c, f); });
    }
    return res;
  }

  function addEccAndInterleave(data, ver) {
    const nb = NUM_BLOCKS[ver], eccLen = ECC_PER_BLOCK[ver];
    const raw = Math.floor(rawModules(ver) / 8);
    const nShort = nb - raw % nb, shortLen = Math.floor(raw / nb);
    const blocks = [], div = rsDivisor(eccLen);
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
      k += dat.length;
      const ecc = rsRemainder(dat, div);
      if (i < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    const out = [];
    for (let i = 0; i < blocks[0].length; i++)
      blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) out.push(b[i]); });
    return out;
  }

  function alignPositions(ver) {
    if (ver === 1) return [];
    const na = Math.floor(ver / 7) + 2, size = ver * 4 + 17;
    const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
    const res = [6];
    for (let pos = size - 7; res.length < na; pos -= step) res.splice(1, 0, pos);
    return res;
  }

  function build(dataBytes, ver) {
    const size = ver * 4 + 17;
    const mod = [], fn = [];
    for (let i = 0; i < size; i++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    const setFn = (x, y, dark) => { mod[y][x] = dark; fn[y][x] = true; };
    const bit = (v, i) => ((v >>> i) & 1) !== 0;

    function drawFinder(cx, cy) {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, d !== 2 && d !== 4);
      }
    }
    function drawAlign(cx, cy) {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
        setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    function drawFormat(mask) {
      const data = (1 << 3) | mask;                       // ECC L = 01
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((data << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) setFn(8, i, bit(bits, i));
      setFn(8, 7, bit(bits, 6)); setFn(8, 8, bit(bits, 7)); setFn(7, 8, bit(bits, 8));
      for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(bits, i));
      for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bits, i));
      for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bits, i));
      setFn(8, size - 8, true);
    }
    function drawVersion() {
      if (ver < 7) return;
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const bits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const c = bit(bits, i), a = size - 11 + (i % 3), b = Math.floor(i / 3);
        setFn(a, b, c); setFn(b, a, c);
      }
    }

    for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    drawFinder(3, 3); drawFinder(size - 4, 3); drawFinder(3, size - 4);
    const ap = alignPositions(ver), n = ap.length;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
      if (!((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))) drawAlign(ap[i], ap[j]);
    drawFormat(0); drawVersion();

    // Daten im Zickzack einzeichnen
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x] && bi < dataBytes.length * 8) { mod[y][x] = bit(dataBytes[bi >>> 3], 7 - (bi & 7)); bi++; }
      }
    }

    function applyMask(m) {
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        let inv;
        switch (m) {
          case 0: inv = (x + y) % 2 === 0; break;
          case 1: inv = y % 2 === 0; break;
          case 2: inv = x % 3 === 0; break;
          case 3: inv = (x + y) % 3 === 0; break;
          case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: inv = x * y % 2 + x * y % 3 === 0; break;
          case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
          default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0; break;
        }
        if (!fn[y][x] && inv) mod[y][x] = !mod[y][x];
      }
    }
    function penalty() {
      let res = 0;
      const addHist = (len, h) => { if (h[0] === 0) len += size; h.pop(); h.unshift(len); };
      const countPat = h => {
        const nn = h[1];
        const core = nn > 0 && h[2] === nn && h[3] === nn * 3 && h[4] === nn && h[5] === nn;
        return (core && h[0] >= nn * 4 && h[6] >= nn ? 1 : 0) + (core && h[6] >= nn * 4 && h[0] >= nn ? 1 : 0);
      };
      const term = (color, len, h) => { if (color) { addHist(len, h); len = 0; } len += size; addHist(len, h); return countPat(h); };
      for (let y = 0; y < size; y++) {
        let rc = false, rx = 0; const h = [0,0,0,0,0,0,0];
        for (let x = 0; x < size; x++) {
          if (mod[y][x] === rc) { rx++; if (rx === 5) res += 3; else if (rx > 5) res++; }
          else { addHist(rx, h); if (!rc) res += countPat(h) * 40; rc = mod[y][x]; rx = 1; }
        }
        res += term(rc, rx, h) * 40;
      }
      for (let x = 0; x < size; x++) {
        let rc = false, ry = 0; const h = [0,0,0,0,0,0,0];
        for (let y = 0; y < size; y++) {
          if (mod[y][x] === rc) { ry++; if (ry === 5) res += 3; else if (ry > 5) res++; }
          else { addHist(ry, h); if (!rc) res += countPat(h) * 40; rc = mod[y][x]; ry = 1; }
        }
        res += term(rc, ry, h) * 40;
      }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
        const c = mod[y][x];
        if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) res += 3;
      }
      let dark = 0;
      for (const row of mod) for (const v of row) if (v) dark++;
      const total = size * size;
      res += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
      return res;
    }

    let best = 0, bestPen = Infinity;
    for (let m = 0; m < 8; m++) {
      applyMask(m); drawFormat(m);
      const p = penalty();
      if (p < bestPen) { bestPen = p; best = m; }
      applyMask(m);
    }
    applyMask(best); drawFormat(best);
    return { size, get: (x, y) => mod[y][x] };
  }

  // text: JS-String (nur Latin-1/ASCII noetig); minVersion wie bei lcd.qrcode(..., version)
  function encode(text, minVersion) {
    const bytes = [];
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    for (let ver = Math.max(1, minVersion || 1); ver <= 40; ver++) {
      const ccBits = ver <= 9 ? 8 : 16;
      const needBits = 4 + ccBits + bytes.length * 8;
      if (needBits > dataCodewords(ver) * 8) continue;
      const bb = [];
      const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1); };
      put(0x4, 4); put(bytes.length, ccBits);
      bytes.forEach(b => put(b, 8));
      const cap = dataCodewords(ver) * 8;
      put(0, Math.min(4, cap - bb.length));
      put(0, (8 - bb.length % 8) % 8);
      for (let pad = 0xEC; bb.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
      const data = [];
      for (let i = 0; i < bb.length; i += 8) { let v = 0; for (let k = 0; k < 8; k++) v = (v << 1) | bb[i + k]; data.push(v); }
      return build(addEccAndInterleave(data, ver), ver);
    }
    return null;
  }
  return { encode };
})();

// =====================================================================
//  FRAMEBUFFER = "lcd" (Nachbildung der benutzten LovyanGFX-Funktionen)
// =====================================================================
class Gfx {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.buf = new Uint32Array(w * h);
    this.cl = 0; this.ct = 0; this.cr = w - 1; this.cb = h - 1;
    this.tsize = 1; this.tfg = 0xFFFF; this.tbg = -1;
    this.dirty = true;
  }
  setClipRect(x, y, w, h) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    if (x < 0) { w += x; x = 0; }
    if (w > this.w - x) w = this.w - x;
    if (w < 1) { x = 0; w = 0; }
    this.cl = x; this.cr = x + w - 1;
    if (y < 0) { h += y; y = 0; }
    if (h > this.h - y) h = this.h - y;
    if (h < 1) { y = 0; h = 0; }
    this.ct = y; this.cb = y + h - 1;
  }
  clearClipRect() { this.cl = 0; this.ct = 0; this.cr = this.w - 1; this.cb = this.h - 1; }

  fillRect(x, y, w, h, c) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    if (w <= 0 || h <= 0) return;
    let x1 = x + w - 1, y1 = y + h - 1;
    if (x < this.cl) x = this.cl;
    if (y < this.ct) y = this.ct;
    if (x1 > this.cr) x1 = this.cr;
    if (y1 > this.cb) y1 = this.cb;
    if (x > x1 || y > y1) return;
    const col = LUT565[c], W = this.w, b = this.buf;
    for (let yy = y; yy <= y1; yy++) b.fill(col, yy * W + x, yy * W + x1 + 1);
    this.dirty = true;
  }
  fillScreen(c) { this.fillRect(0, 0, this.w, this.h, c); }
  px(x, y, c) {
    if (x < this.cl || x > this.cr || y < this.ct || y > this.cb) return;
    this.buf[y * this.w + x] = LUT565[c];
    this.dirty = true;
  }
  drawFastHLine(x, y, w, c) { this.fillRect(x, y, w, 1, c); }
  drawFastVLine(x, y, h, c) { this.fillRect(x, y, 1, h, c); }
  drawRect(x, y, w, h, c) {
    x |= 0; y |= 0; w |= 0; h |= 0;
    if (w <= 0 || h <= 0) return;
    this.drawFastHLine(x, y, w, c); this.drawFastHLine(x, y + h - 1, w, c);
    this.drawFastVLine(x, y, h, c); this.drawFastVLine(x + w - 1, y, h, c);
  }
  drawLine(x0, y0, x1, y1, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    if (steep) { [x0, y0] = [y0, x0]; [x1, y1] = [y1, x1]; }
    if (x0 > x1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }
    const dx = x1 - x0, dy = Math.abs(y1 - y0);
    let err = dx >> 1, y = y0;
    const ystep = y0 < y1 ? 1 : -1;
    for (let x = x0; x <= x1; x++) {
      if (steep) this.px(y, x, c); else this.px(x, y, c);
      err -= dy;
      if (err < 0) { y += ystep; err += dx; }
    }
  }
  drawCircleHelper(x0, y0, r, corner, c) {
    let f = 1 - r, ddx = 1, ddy = -2 * r, x = 0, y = r;
    while (x < y) {
      if (f >= 0) { y--; ddy += 2; f += ddy; }
      x++; ddx += 2; f += ddx;
      if (corner & 0x4) { this.px(x0 + x, y0 + y, c); this.px(x0 + y, y0 + x, c); }
      if (corner & 0x2) { this.px(x0 + x, y0 - y, c); this.px(x0 + y, y0 - x, c); }
      if (corner & 0x8) { this.px(x0 - y, y0 + x, c); this.px(x0 - x, y0 + y, c); }
      if (corner & 0x1) { this.px(x0 - y, y0 - x, c); this.px(x0 - x, y0 - y, c); }
    }
  }
  fillCircleHelper(x0, y0, r, corners, delta, c) {
    let f = 1 - r, ddx = 1, ddy = -2 * r, x = 0, y = r, ppx = x, ppy = y;
    delta++;
    while (x < y) {
      if (f >= 0) { y--; ddy += 2; f += ddy; }
      x++; ddx += 2; f += ddx;
      if (x < y + 1) {
        if (corners & 1) this.drawFastVLine(x0 + x, y0 - y, 2 * y + delta, c);
        if (corners & 2) this.drawFastVLine(x0 - x, y0 - y, 2 * y + delta, c);
      }
      if (y !== ppy) {
        if (corners & 1) this.drawFastVLine(x0 + ppy, y0 - ppx, 2 * ppx + delta, c);
        if (corners & 2) this.drawFastVLine(x0 - ppy, y0 - ppx, 2 * ppx + delta, c);
        ppy = y;
      }
      ppx = x;
    }
  }
  fillCircle(x0, y0, r, c) {
    x0 |= 0; y0 |= 0; r |= 0;
    if (r < 0) return;
    this.drawFastVLine(x0, y0 - r, 2 * r + 1, c);
    this.fillCircleHelper(x0, y0, r, 3, 0, c);
  }
  fillRoundRect(x, y, w, h, r, c) {
    x |= 0; y |= 0; w |= 0; h |= 0; r |= 0;
    const mr = Math.min(w, h) >> 1;
    if (r > mr) r = mr;
    this.fillRect(x + r, y, w - 2 * r, h, c);
    this.fillCircleHelper(x + w - r - 1, y + r, r, 1, h - 2 * r - 1, c);
    this.fillCircleHelper(x + r, y + r, r, 2, h - 2 * r - 1, c);
  }
  drawRoundRect(x, y, w, h, r, c) {
    x |= 0; y |= 0; w |= 0; h |= 0; r |= 0;
    const mr = Math.min(w, h) >> 1;
    if (r > mr) r = mr;
    this.drawFastHLine(x + r, y, w - 2 * r, c);
    this.drawFastHLine(x + r, y + h - 1, w - 2 * r, c);
    this.drawFastVLine(x, y + r, h - 2 * r, c);
    this.drawFastVLine(x + w - 1, y + r, h - 2 * r, c);
    this.drawCircleHelper(x + r, y + r, r, 1, c);
    this.drawCircleHelper(x + w - r - 1, y + r, r, 2, c);
    this.drawCircleHelper(x + w - r - 1, y + h - r - 1, r, 4, c);
    this.drawCircleHelper(x + r, y + h - r - 1, r, 8, c);
  }
  fillTriangle(x0, y0, x1, y1, x2, y2, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; x2 |= 0; y2 |= 0;
    let a, b, y, last;
    if (y0 > y1) { [y0, y1] = [y1, y0]; [x0, x1] = [x1, x0]; }
    if (y1 > y2) { [y2, y1] = [y1, y2]; [x2, x1] = [x1, x2]; }
    if (y0 > y1) { [y0, y1] = [y1, y0]; [x0, x1] = [x1, x0]; }
    if (y0 === y2) {
      a = b = x0;
      if (x1 < a) a = x1; else if (x1 > b) b = x1;
      if (x2 < a) a = x2; else if (x2 > b) b = x2;
      this.drawFastHLine(a, y0, b - a + 1, c);
      return;
    }
    const dx01 = x1 - x0, dy01 = y1 - y0, dx02 = x2 - x0, dy02 = y2 - y0, dx12 = x2 - x1, dy12 = y2 - y1;
    let sa = 0, sb = 0;
    last = y1 === y2 ? y1 : y1 - 1;
    for (y = y0; y <= last; y++) {
      a = x0 + Math.trunc(sa / dy01); b = x0 + Math.trunc(sb / dy02);
      sa += dx01; sb += dx02;
      if (a > b) [a, b] = [b, a];
      this.drawFastHLine(a, y, b - a + 1, c);
    }
    sa = dx12 * (y - y1); sb = dx02 * (y - y0);
    for (; y <= y2; y++) {
      a = x1 + Math.trunc(sa / dy12); b = x0 + Math.trunc(sb / dy02);
      sa += dx12; sb += dx02;
      if (a > b) [a, b] = [b, a];
      this.drawFastHLine(a, y, b - a + 1, c);
    }
  }

  // ---- Text (Font0: 6x8 Zelle je Zeichen, ganzzahlige Vergroesserung) ----
  setTextSize(s) { this.tsize = s; }
  setTextColor(fg, bg) { this.tfg = fg; this.tbg = (bg === undefined || bg === fg) ? -1 : bg; }
  textWidth(str) { return 6 * this.tsize * String(str).length; }
  drawString(str, x, y) {
    str = String(str); x |= 0; y |= 0;
    const s = this.tsize, cw = 6 * s;
    for (let i = 0; i < str.length; i++) {
      const cx = x + i * cw;
      if (cx > this.cr || cx + cw <= this.cl) continue;
      this._glyph(str.charCodeAt(i), cx, y, s);
    }
  }
  _glyph(code, x, y, s) {
    if (this.tbg >= 0) this.fillRect(x, y, 6 * s, 8 * s, this.tbg);
    if (code < 32 || code > 126) return;
    const o = (code - 32) * 5;
    for (let col = 0; col < 5; col++) {
      const bits = FONT5X7[o + col];
      let row = 0;
      while (row < 8) {
        if ((bits >> row) & 1) {
          let run = 1;
          while (row + run < 8 && ((bits >> (row + run)) & 1)) run++;
          this.fillRect(x + col * s, y + row * s, s, run * s, this.tfg);
          row += run;
        } else row++;
      }
    }
  }

  // ---- QR-Code wie LGFXBase::qrcode: weisses Quadrat, ganzzahlige Modulgroesse, Version = Mindestversion ----
  qrcode(str, x, y, width, version) {
    x |= 0; y |= 0; width |= 0;
    this.fillRect(x, y, width, width, TFT_WHITE);
    const q = QR.encode(str, version || 1);
    if (!q) return;
    const th = idiv(width, q.size);
    if (!th) return;
    const len = q.size * th, xo = x + ((width - len) >> 1), yo = y + ((width - len) >> 1);
    for (let yy = 0; yy < q.size; yy++) for (let xx = 0; xx < q.size; xx++)
      if (q.get(xx, yy)) this.fillRect(xx * th + xo, yy * th + yo, th, th, TFT_BLACK);
  }
}

// ---- 02_fastled.js ----
// =====================================================================
//  FASTLED-FUNKTIONEN (Nachbildung der benutzten Teile, 8-Bit-Arithmetik wie im Original)
// =====================================================================
const scale8 = (i, s) => (i * (1 + s)) >> 8;
const scale8_video = (i, s) => ((i * s) >> 8) + ((i && s) ? 1 : 0);

const SIN8_B = [0, 49, 49, 41, 90, 27, 117, 10];
function sin8(theta) {
  theta &= 255;
  let offset = theta;
  if (theta & 0x40) offset = 255 - offset;
  offset &= 0x3F;
  let sec = offset & 0x0F;
  if (theta & 0x40) sec++;
  const section = offset >> 4;
  const b = SIN8_B[section * 2], m16 = SIN8_B[section * 2 + 1];
  const mx = (m16 * sec) >> 4;
  let y = mx + b;
  if (theta & 0x80) y = -y;
  return (y + 128) & 255;
}

// beat88 -> beat16 -> beat8 (millis-basiert, 32-Bit-Ueberlauf wie auf dem ESP)
function beat88(bpm88, timebase) { return (((millis() - timebase) * bpm88 * 280) >>> 16) & 0xFFFF; }
function beat8(bpm, timebase) {
  const b88 = bpm < 256 ? bpm << 8 : bpm;
  return beat88(b88, timebase || 0) >> 8;
}
function beatsin8(bpm, lo, hi, timebase, phase) {
  const beat = beat8(bpm, timebase || 0);
  const s = sin8((beat + (phase || 0)) & 255);
  return lo + scale8(s, hi - lo);
}

// CHSV -> CRGB (hsv2rgb_rainbow, FastLED-Standard)
function hsv(h, s, v) {
  h &= 255;
  const offset = h & 0x1F;
  const offset8 = (offset << 3) & 255;
  const third = scale8(offset8, 85);
  const twothirds = scale8(offset8, 170);
  let r, g, b;
  if (!(h & 0x80)) {
    if (!(h & 0x40)) {
      if (!(h & 0x20)) { r = 255 - third; g = third; b = 0; }
      else { r = 171; g = 85 + third; b = 0; }
    } else {
      if (!(h & 0x20)) { r = 171 - twothirds; g = 170 + third; b = 0; }
      else { r = 0; g = 255 - third; b = third; }
    }
  } else {
    if (!(h & 0x40)) {
      if (!(h & 0x20)) { r = 0; g = 171 - twothirds; b = 85 + twothirds; }
      else { r = third; g = 0; b = 255 - third; }
    } else {
      if (!(h & 0x20)) { r = 85 + third; g = 0; b = 171 - third; }
      else { r = 170 + third; g = 0; b = 85 - third; }
    }
  }
  if (s !== 255) {
    if (s === 0) { r = 255; g = 255; b = 255; }
    else {
      let desat = 255 - s;
      desat = scale8_video(desat, desat);
      const satscale = 255 - desat;
      if (r) r = scale8(r, satscale);
      if (g) g = scale8(g, satscale);
      if (b) b = scale8(b, satscale);
      r = Math.min(255, r + desat); g = Math.min(255, g + desat); b = Math.min(255, b + desat);
    }
  }
  if (v !== 255) {
    v = scale8_video(v, v);
    if (v === 0) { r = 0; g = 0; b = 0; }
    else {
      if (r) r = scale8(r, v);
      if (g) g = scale8(g, v);
      if (b) b = scale8(b, v);
    }
  }
  return [r & 255, g & 255, b & 255];
}

function blend8(a, b, amountOfB) {
  const amountOfA = 255 - amountOfB;
  return (a * amountOfA + a + b * amountOfB + b) >> 8;
}
// Pixel-Zugriff auf Uint8Array (r,g,b hintereinander)
function setPix(a, i, c) { const o = i * 3; a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; }
function fillSolid(a, off, n, c) { for (let i = 0; i < n; i++) setPix(a, off + i, c); }
function nblendPix(a, i, c, amt) {
  if (amt === 0) return;
  const o = i * 3;
  if (amt === 255) { a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = c[2]; return; }
  a[o] = blend8(a[o], c[0], amt); a[o + 1] = blend8(a[o + 1], c[1], amt); a[o + 2] = blend8(a[o + 2], c[2], amt);
}
function nscale8videoColor(c, scale) {
  const nz = scale !== 0 ? 1 : 0;
  return c.map(v => (v === 0 ? 0 : (((v * scale) >> 8) + nz) & 255));
}
function nscale8videoArray(a, count, scale) {
  const nz = scale !== 0 ? 1 : 0;
  for (let i = 0; i < count * 3; i++) { const v = a[i]; a[i] = v === 0 ? 0 : (((v * scale) >> 8) + nz); }
}
// WS2812-Leistungsabschaetzung wie FastLED (red 16 mA, green 11 mA, blue 15 mA, dunkel 1 mA bei 5 V)
function unscaledPower_mW(a, n) {
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < n; i++) { r += a[i * 3]; g += a[i * 3 + 1]; b += a[i * 3 + 2]; }
  return ((r * 80) >>> 8) + ((g * 55) >>> 8) + ((b * 75) >>> 8) + 5 * n;
}

// ---- 03_proto.js ----
// =====================================================================
//  UART-PROTOKOLL / HOOKS / SPEICHER
// =====================================================================
const MSG = { PING: 1, GAME_STATE: 2, SCORE_EVENT: 3, GAME_OVER: 4, CMD: 5,
              NAMES: 0x25, COLORS: 0x26, WIFI: 0x27, IMG_BEGIN: 0x28, IMG_DATA: 0x29, IMG_END: 0x2A, IMG_DEL: 0x2B };
const CMD = { MENU_UP: 1, MENU_DOWN: 2, MENU_OK: 3, RESET: 4, SYNC: 5 };
const LINK_STATE_LEN = 15;
const LINK_ALIVE_MS = 2500;

// Rueckmeldungen an die Oberflaeche
const Hooks = { log() {}, boardLed() {}, hit() {}, blocked() {} };

// "Preferences" (NVS) -> localStorage, falls verfuegbar
const Store = (function () {
  const prefix = 'vaWeb.';
  const mem = {};
  let ok = false;
  ok = false;   // Webseite: Einstellungen nur im Speicher (bis die Seite neu geladen wird)
  return {
    get(k, d) {
      if (ok) { try { const v = localStorage.getItem(prefix + k); if (v !== null) return JSON.parse(v); } catch (e) {} }
      return (k in mem) ? mem[k] : d;
    },
    set(k, v) { mem[k] = v; if (ok) { try { localStorage.setItem(prefix + k, JSON.stringify(v)); } catch (e) {} } },
    remove(k) { delete mem[k]; if (ok) { try { localStorage.removeItem(prefix + k); } catch (e) {} } },
    clearAll() {
      Object.keys(mem).forEach(k => delete mem[k]);
      if (ok) { try { Object.keys(localStorage).filter(k => k.indexOf(prefix) === 0 && k.indexOf('view.') < 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
    },
    persistent: () => ok
  };
})();

// Serielle Verbindung zwischen Main-ESP und Display (115200 Baud, 8N1 = 87 us je Byte)
const Link = {
  connected: true,
  queue: [],
  acks: [],
  ackedSeq: new Array(256).fill(false),
  seq: 0, lastSeqNo: 0, lastAt: { d: 0, m: 0 },
  lastRxMain: -1e9, lastRxDisp: -1e9,
  stats: { toDisp: 0, toMain: 0, lost: 0 },
  _lat(len) { return Math.max(1, Math.ceil(((len + 8) * 10) / 115.2)); },   // Rahmen ~8 Byte + Nutzdaten
  _send(to, type, payload, wantAck) {
    if (!this.connected) { this.stats.lost++; return false; }
    const data = Uint8Array.from(payload || []);
    const seq = (this.seq = (this.seq + 1) & 255);
    this.lastSeqNo = seq;
    this.ackedSeq[seq] = false;
    // Nachrichten laufen je Richtung nacheinander ueber die Leitung
    const prev = this.lastAt[to] || 0;
    const at = Math.max(millis(), prev) + this._lat(data.length);
    this.lastAt[to] = at;
    this.queue.push({ to, at, type, payload: data, seq, wantAck });
    return true;
  },
  sendToDisp(type, payload, wantAck) { this.stats.toDisp++; return this._send('d', type, payload, wantAck); },
  sendToMain(type, payload, wantAck) { this.stats.toMain++; return this._send('m', type, payload, wantAck); },
  lastSeq() { return this.lastSeqNo; },
  acked(seq) { return this.ackedSeq[seq & 255] === true; },
  pump() {
    const now = millis();
    while (this.queue.length && this.queue[0].at <= now) {
      const m = this.queue.shift();
      if (!this.connected) continue;
      if (m.to === 'd') {
        this.lastRxDisp = now;
        Disp.onMessage(m.type, m.payload);
        if (m.wantAck) this.acks.push({ at: now + 1, seq: m.seq });   // Display bestaetigt
        this.lastRxMain = now;
      } else {
        this.lastRxMain = now;
        Main.onMessage(m.type, m.payload);
      }
    }
    while (this.acks.length && this.acks[0].at <= now) {
      const a = this.acks.shift();
      if (this.connected) this.ackedSeq[a.seq] = true;
    }
  },
  aliveMain() { return this.connected && millis() - this.lastRxMain < LINK_ALIVE_MS; },
  aliveDisp() { return this.connected && millis() - this.lastRxDisp < LINK_ALIVE_MS; },
  setConnected(c) { this.connected = !!c; if (!c) { this.queue.length = 0; this.acks.length = 0; this.lastAt = { d: 0, m: 0 }; } },
  reset() { this.lastAt = { d: 0, m: 0 }; this.queue.length = 0; this.acks.length = 0; this.ackedSeq.fill(false); this.lastRxMain = -1e9; this.lastRxDisp = -1e9; }
};

// ---- 04_disp.js ----
// =====================================================================
//  DISPLAY-ESP (CrowPanel 7", Version 5) - 1:1-Portierung der Zeichenlogik
// =====================================================================
const Disp = (function () {
  const lcd = new Gfx(800, 480);

  // ---------- Spielmodi (muss zum Main-ESP passen) ----------
  const MODE_MENU = 0, MODE_FREE = 1, MODE_CLASSIC_SETUP_PLAYERS = 2, MODE_CLASSIC_SETUP_TARGET = 3,
        MODE_CLASSIC_PLAYING = 4, MODE_TARGET_HUNT = 5, MODE_TIME_ATTACK = 6, MODE_GAME_OVER = 7,
        MODE_SETTINGS = 8, MODE_INFO = 9;
  const SETTING_COUNT = 10;
  const WINNER_TIME_ATTACK = 250, WINNER_TARGET = 251;

  const rgb = rgb565;
  const LY_CLASSIC = 0, LY_ARCADE = 1, LY_TERMINAL = 2, LY_ARENA = 3, LY_BENTO = 4, LAYOUT_COUNT = 5;

  const THEMES = [
    { bg: 0x10A2, panel: 0x2104, panel2: 0x2945, accent: 0x05FF, sel: 0x043F, good: 0x05E0, bad: 0xF800, warn: 0xFFE0, text: 0xFFFF, dim: 0x8410, dark: 0x39E7,
      radius: 14, style: 0, title: "Wurfspiel Timo Kohler",
      modes: ["Freies Spiel", "Classic", "Zieljagd", "Zeitdruck"],
      sideTitle: "SPIELMODI", nextGame: "DEIN NAECHSTES SPIEL", start: "OK DRUECKEN ZUM STARTEN", timeLabel: "RESTZEIT", layoutName: "CLASSIC" },
    { bg: rgb(18, 0, 32), panel: rgb(40, 0, 60), panel2: rgb(70, 0, 100), accent: rgb(255, 0, 200), sel: rgb(130, 0, 170),
      good: rgb(0, 255, 120), bad: rgb(255, 40, 60), warn: rgb(255, 230, 0), text: rgb(255, 255, 255),
      dim: rgb(190, 150, 220), dark: rgb(100, 40, 130),
      radius: 3, style: 1, title: "ARCADE WURFLIGA",
      modes: ["FREE PLAY", "VERSUS", "TARGET HUNT", "TIME RUSH"],
      sideTitle: "- LEVEL -", nextGame: ">> NEXT GAME <<", start: "PRESS OK = START", timeLabel: "TIME LEFT", layoutName: "ARCADE" },
    { bg: rgb(0, 10, 0), panel: rgb(0, 28, 0), panel2: rgb(0, 45, 5), accent: rgb(0, 255, 70), sel: rgb(0, 90, 30),
      good: rgb(0, 255, 70), bad: rgb(255, 90, 0), warn: rgb(255, 190, 0), text: rgb(170, 255, 170),
      dim: rgb(0, 150, 55), dark: rgb(0, 70, 25),
      radius: 0, style: 2, title: "> VA-TERMINAL_",
      modes: ["[1] FREI", "[2] CLASSIC", "[3] ZIEL", "[4] ZEIT"],
      sideTitle: "$ MODUS", nextGame: "$ NEXT_GAME", start: "[OK] STARTEN", timeLabel: "T-MINUS", layoutName: "TERMINAL" },
    { bg: rgb(5, 10, 25), panel: rgb(14, 22, 48), panel2: rgb(24, 36, 72), accent: rgb(0, 220, 255), sel: rgb(0, 90, 150),
      good: rgb(0, 230, 110), bad: rgb(255, 70, 70), warn: rgb(255, 200, 0), text: rgb(255, 255, 255),
      dim: rgb(130, 150, 190), dark: rgb(40, 55, 95),
      radius: 20, style: 3, title: "WURF-ARENA",
      modes: ["FREIES SPIEL", "CLASSIC", "ZIELJAGD", "ZEITDRUCK"],
      sideTitle: "", nextGame: "", start: "OK DRUECKEN ZUM STARTEN", timeLabel: "RESTZEIT", layoutName: "ARENA" },
    { bg: rgb(22, 18, 16), panel: rgb(40, 34, 30), panel2: rgb(60, 52, 46), accent: rgb(255, 140, 40), sel: rgb(150, 70, 10),
      good: rgb(120, 220, 90), bad: rgb(255, 80, 70), warn: rgb(255, 210, 70), text: rgb(255, 245, 235),
      dim: rgb(170, 150, 135), dark: rgb(75, 65, 58),
      radius: 14, style: 4, title: "WURFSPIEL",
      modes: ["FREIES SPIEL", "CLASSIC", "ZIELJAGD", "ZEITDRUCK"],
      sideTitle: "", nextGame: "", start: "OK DRUECKEN ZUM STARTEN", timeLabel: "ZEIT", layoutName: "BENTO" }
  ];
  let th = THEMES[0];

  // Lochfarben - identisch zu den LED-Ringen am Main-ESP
  let HOLE_RGB = [rgb(0, 120, 255), rgb(200, 0, 255), rgb(255, 140, 0)];

  const layoutIndex = () => THEMES.indexOf(th);
  const sidebarLayout = () => layoutIndex() <= LY_TERMINAL;

  // ---------- Layout-Masse ----------
  const SCREEN_W = 800, SCREEN_H = 480, HEADER_H = 64, FOOTER_Y = 438;
  const SIDEBAR_W = 200, MAIN_X = 200, MAIN_W = 600, MAIN_CENTER_X = 500;
  const bodyCx = () => (sidebarLayout() ? MAIN_CENTER_X : SCREEN_W / 2);
  const NUMBER_BUFFER_W = 460, NUMBER_BUFFER_H = 150;
  const BADGE_X = 345, BADGE_Y = 400, BADGE_W = 310, BADGE_H = 32;

  // ---------- Spielzustand ----------
  function newGS() {
    return {
      score: 0, goalScore: 100, record: 0, mode: MODE_MENU, menuSelection: 0, playerCount: 1, activePlayer: 0,
      targetHole: 0, secondsLeft: 120, targetHits: 0, winnerPlayer: 255, layout: 0, timeSec: 120,
      sOuter: 0, sHole: 0, sFlags: 0, sHitFlash: 10, sCooldown: 5, sStandby: 3, newRecord: 0, reserved: 0
    };
  }
  const GS_KEYS = Object.keys(newGS());
  const gsEqual = (a, b) => { for (const k of GS_KEYS) if (a[k] !== b[k]) return false; return true; };

  let state = newGS(), drawnState = newGS();
  let configuredTimeSeconds = 120;
  let haveState = false, screenDrawn = false, stateDirty = true;
  let linkDrawn = false, lastLinkAlive = false;
  let lastPlayedMode = 0;

  let playerNames = ["", "", "", "", ""];
  let wifiSsid = "VA-Wurfspiel", wifiPass = "wurfspiel1";
  const WEB_ADDRESS = "192.168.4.1";

  const IMG_W = 176, IMG_H = 176, IMG_ROW_BYTES = 22, IMG_BYTES = 3872, IMG_SLOTS = 4, IMG_NAME_LEN = 16;
  const imgs = [];
  for (let i = 0; i < IMG_SLOTS; i++) imgs.push({ have: false, name: "", bits: new Uint8Array(IMG_BYTES) });
  let infoDirty = false;

  // ---------- Trefferhinweis ----------
  let hitActive = false, hitCorrect = true, hitDirty = true;
  let hitHole = 0, hitValue = 0, hitStartedAt = 0;
  let lastHitValid = false, lastHitValue = 0;
  const HIT_DISPLAY_MS = 600;

  // =====================================================
  // HILFSFUNKTIONEN
  // =====================================================
  const readU16 = (p, o) => p[o] | (p[o + 1] << 8);

  function playerChipName(i) {
    if (i < 5 && playerNames[i].length) return playerNames[i].toUpperCase();
    return "P" + (i + 1);
  }
  function playerTitleName(i) {
    if (i < 5 && playerNames[i].length) return playerNames[i].toUpperCase();
    return "SPIELER " + (i + 1);
  }
  const isPlayingScreen = () => state.mode === MODE_FREE || state.mode === MODE_CLASSIC_PLAYING ||
                                state.mode === MODE_TARGET_HUNT || state.mode === MODE_TIME_ATTACK;

  let lastPlayedModeRef = () => lastPlayedMode;
  function sidebarSelection() {
    switch (state.mode) {
      case MODE_MENU: return state.menuSelection;
      case MODE_FREE: return 0;
      case MODE_CLASSIC_SETUP_PLAYERS: case MODE_CLASSIC_SETUP_TARGET: case MODE_CLASSIC_PLAYING: return 1;
      case MODE_TARGET_HUNT: return 2;
      case MODE_TIME_ATTACK: return 3;
      case MODE_GAME_OVER:
        if (state.winnerPlayer < 5) return 1;
        if (state.winnerPlayer === WINNER_TIME_ATTACK) return 3;
        if (state.winnerPlayer === WINNER_TARGET) return 2;
        return lastPlayedModeRef();
      case MODE_INFO: return 255;
      default: return 0;
    }
  }
  function headerModeTitle() {
    if (!haveState) return "VERBINDUNG";
    switch (state.mode) {
      case MODE_SETTINGS: return "EINSTELLUNGEN";
      case MODE_INFO: return "INFO / QR";
      case MODE_MENU: return "MODUSAUSWAHL";
      case MODE_FREE: return "FREIES SPIEL";
      case MODE_CLASSIC_SETUP_PLAYERS: case MODE_CLASSIC_SETUP_TARGET: case MODE_CLASSIC_PLAYING: return "CLASSIC";
      case MODE_TARGET_HUNT: return "ZIELJAGD";
      case MODE_TIME_ATTACK: return "ZEITDRUCK";
      case MODE_GAME_OVER: return "SPIELENDE";
      default: return "";
    }
  }
  const modeTitle = i => ["FREIES SPIEL", "CLASSIC", "ZIELJAGD", "ZEITDRUCK"][i & 3];
  function modeHeadline(i) {
    switch (i) {
      case 0: return "10 / 20 / 30";
      case 1: return "1 - 5 SPIELER";
      case 2: return "TREFFE GRUEN";
      default: return configuredTimeSeconds + " SEKUNDEN";
    }
  }
  function modeHeadColor(i) { switch (i) { case 2: return th.good; case 3: return th.bad; default: return th.warn; } }
  const modeLine1 = i => ["Jeder Treffer gibt Punkte.", "Erreiche zuerst die Zielpunkte.", "Nur das aktive Loch zaehlt.", "Sammle so viele Punkte wie moeglich."][i & 3];
  const modeLine2 = i => ["Ohne Zeitlimit spielen.", "UP wechselt den Spieler.", "Danach erscheint ein neues Ziel.", "Die Zeit laeuft!"][i & 3];
  const pad2 = n => (n < 10 ? "0" : "") + n;
  const fmtTime = s => pad2(Math.floor(s / 60)) + ":" + pad2(s % 60);

  function centeredText(text, centerX, y, size, color) {
    lcd.setTextSize(size); lcd.setTextColor(color);
    const width = lcd.textWidth(text);
    lcd.drawString(text, centerX - idiv(width, 2), y);
  }

  function panel(x, y, w, h, border) {
    if (border === undefined) border = th.accent;
    lcd.fillRoundRect(x, y, w, h, th.radius, th.panel);
    lcd.drawRoundRect(x, y, w, h, th.radius, border);
    if (th.style === 1) lcd.drawRoundRect(x + 3, y + 3, w - 6, h - 6, th.radius, th.dark);
  }

  // Grosse Zahl (im Original ueber ein Sprite, hier direkt mit Clip auf das Feld)
  function numberBox(x, y, w, h, value, color, maxSize, minDigits, bg) {
    if (maxSize === undefined) maxSize = 16;
    if (minDigits === undefined) minDigits = 3;
    const fillColor = (bg === undefined || bg < 0) ? th.panel : bg;
    let text = String(value);
    while (text.length < minDigits) text = "0" + text;
    const length = text.length;
    let size = maxSize;
    while (size > 1 && (length * 6 * size > w - 8 || 8 * size > h - 4)) size--;

    if (w <= NUMBER_BUFFER_W && h <= NUMBER_BUFFER_H) {
      lcd.fillRect(x, y, w, h, fillColor);
      lcd.setClipRect(x, y, w, h);
      lcd.setTextSize(size); lcd.setTextColor(color);
      const textW = lcd.textWidth(text), textH = 8 * size;
      lcd.drawString(text, x + idiv(w - textW, 2), y + idiv(h - textH, 2));
      lcd.clearClipRect();
    } else {
      lcd.fillRect(x, y, w, h, fillColor);
      centeredText(text, x + idiv(w, 2), y + idiv(h - 8 * size, 2), size, color);
    }
  }

  function drawBar(x, y, w, h, value, maxValue, color) {
    if (maxValue === 0) maxValue = 1;
    if (value > maxValue) value = maxValue;
    const filled = Math.floor((w * value) / maxValue);
    lcd.fillRect(x, y, w, h, th.panel2);
    if (filled > 0) lcd.fillRect(x, y, filled, h, color);
    lcd.drawRect(x - 1, y - 1, w + 2, h + 2, th.dark);
  }

  function drawPlayerChips(centerX, y, cardW, cardH, gap) {
    const totalWidth = state.playerCount * cardW + (state.playerCount - 1) * gap;
    const startX = centerX - idiv(totalWidth, 2);
    const r = th.radius > 10 ? 10 : th.radius;
    const maxSize = cardH >= 44 ? 3 : 2;
    for (let i = 0; i < state.playerCount; i++) {
      const x = startX + i * (cardW + gap);
      const active = i === state.activePlayer;
      lcd.fillRoundRect(x, y, cardW, cardH, r, active ? th.sel : th.panel);
      lcd.drawRoundRect(x, y, cardW, cardH, r, active ? th.accent : th.dark);
      const label = playerChipName(i);
      let textSize = maxSize;
      while (textSize > 1 && label.length * 6 * textSize > cardW - 8) textSize--;
      centeredText(label, x + idiv(cardW, 2), y + idiv(cardH - 8 * textSize, 2), textSize, active ? th.warn : th.dim);
    }
  }

  function drawModeIcon(idx, cx, cy, r, col, bg) {
    switch (idx) {
      case 0:
        lcd.fillCircle(cx, cy, r, col); lcd.fillCircle(cx, cy, idiv(r * 3, 4), bg);
        lcd.fillCircle(cx, cy, idiv(r, 2), col); lcd.fillCircle(cx, cy, idiv(r, 4), bg);
        break;
      case 1:
        for (let s = -1; s <= 1; s += 2) {
          const px = cx + s * idiv(r, 2);
          lcd.fillCircle(px, cy - idiv(r, 3), idiv(r, 4), col);
          lcd.fillRoundRect(px - idiv(r, 3), cy, idiv(r * 2, 3), idiv(r * 3, 5), idiv(r, 5), col);
        }
        break;
      case 2:
        lcd.fillCircle(cx, cy, r, col); lcd.fillCircle(cx, cy, r - 3, bg);
        lcd.fillRect(cx - r - 5, cy - 1, 2 * r + 11, 3, col);
        lcd.fillRect(cx - 1, cy - r - 5, 3, 2 * r + 11, col);
        lcd.fillCircle(cx, cy, idiv(r, 4), col);
        break;
      default:
        lcd.fillCircle(cx, cy, r, col); lcd.fillCircle(cx, cy, r - 3, bg);
        lcd.fillRect(cx - 1, cy - idiv(r * 2, 3), 3, idiv(r * 2, 3) + 2, col);
        lcd.fillRect(cx - 1, cy - 1, idiv(r * 2, 3), 3, col);
        lcd.fillCircle(cx, cy, 3, col);
        break;
    }
  }

  // =====================================================
  // KOPFZEILE / FUSSZEILE
  // =====================================================
  function drawLinkIcon() {
    const connected = Link.aliveDisp();
    const color = connected ? th.good : th.bad;
    lcd.fillRect(736, 10, 56, 44, th.panel);
    lcd.fillRoundRect(740, 36, 12, 14, 2, color);
    lcd.fillRoundRect(758, 26, 12, 24, 2, color);
    lcd.fillRoundRect(776, 16, 12, 34, 2, color);
    if (!connected) {
      lcd.drawLine(738, 15, 790, 51, th.text);
      lcd.drawLine(738, 16, 790, 52, th.text);
    }
    lastLinkAlive = connected; linkDrawn = true;
  }

  function drawHeader() {
    lcd.fillRect(0, 0, SCREEN_W, HEADER_H, th.panel);
    if (th.style === 0) {
      lcd.drawFastHLine(0, HEADER_H - 1, SCREEN_W, th.accent);
    } else if (th.style === 1) {
      lcd.drawFastHLine(0, HEADER_H - 1, SCREEN_W, th.accent);
      lcd.drawFastHLine(0, HEADER_H - 4, SCREEN_W, th.warn);
      for (let x = 430; x < 730; x += 30) lcd.fillTriangle(x, 8, x - 4, 14, x + 4, 14, th.warn);
    } else if (th.style === 2) {
      for (let y = 0; y < HEADER_H; y += 3) lcd.drawFastHLine(0, y, SCREEN_W, th.panel2);
      lcd.drawFastHLine(0, HEADER_H - 1, SCREEN_W, th.accent);
    } else if (th.style === 3) {
      lcd.drawFastHLine(0, HEADER_H - 1, SCREEN_W, th.dark);
      lcd.fillRect(SCREEN_W / 2 - 120, HEADER_H - 3, 240, 3, th.accent);
    } else {
      lcd.drawFastHLine(0, HEADER_H - 1, SCREEN_W, th.dark);
      lcd.fillRect(0, HEADER_H - 4, 170, 4, th.accent);
    }
    lcd.setTextSize(3); lcd.setTextColor(th.style === 1 ? th.warn : th.text);
    lcd.drawString(th.title, 20, 20);
    lcd.setTextSize(2); lcd.setTextColor(th.accent);
    lcd.drawString(headerModeTitle(), 455, 25);
    drawLinkIcon();
  }

  function drawFooter(left, right) {
    lcd.fillRect(0, FOOTER_Y, SCREEN_W, SCREEN_H - FOOTER_Y, th.panel);
    lcd.drawFastHLine(0, FOOTER_Y, SCREEN_W, th.style >= 3 ? th.dark : th.accent);
    if (th.style === 1) lcd.drawFastHLine(0, FOOTER_Y + 3, SCREEN_W, th.warn);
    lcd.setTextSize(2); lcd.setTextColor(th.dim);
    const small = lcd.textWidth(left) + lcd.textWidth(right) > SCREEN_W - 60;
    if (small) lcd.setTextSize(1);
    lcd.drawString(left, 18, FOOTER_Y + (small ? 18 : 13));
    lcd.setTextColor(th.warn);
    const width = lcd.textWidth(right);
    lcd.drawString(right, SCREEN_W - 18 - width, FOOTER_Y + (small ? 8 : 3));
    lcd.setTextSize(2); lcd.setTextColor(th.dim);
    const creditW = lcd.textWidth("Timo Kohler");
    lcd.drawString("Timo Kohler", SCREEN_W - 18 - creditW, FOOTER_Y + 24);
  }

  function drawPlayFooter() {
    switch (state.mode) {
      case MODE_FREE: drawFooter("RESET: Punkte = 0", "Bei 0: Zurueck"); break;
      case MODE_CLASSIC_PLAYING: drawFooter("UP: Naechster Spieler", "RESET: Abbruch"); break;
      case MODE_TARGET_HUNT: drawFooter("RESET: Abbruch", "Nur das Ziel zaehlt"); break;
      case MODE_TIME_ATTACK: drawFooter("RESET: Abbruch", "Punktejagd gegen die Zeit"); break;
      default: break;
    }
  }

  // =====================================================
  // SEITENLEISTE (CLASSIC / ARCADE / TERMINAL)
  // =====================================================
  function drawSidebarItem(index) {
    if (index > 3) return;
    const x = 10, y = 128 + index * 64, w = 180, h = 52;
    const selected = haveState && index === sidebarSelection();
    const fill = selected ? th.sel : th.panel;
    const border = selected ? th.accent : th.dark;
    const r = th.radius > 10 ? 10 : th.radius;
    lcd.fillRoundRect(x, y, w, h, r, fill);
    lcd.drawRoundRect(x, y, w, h, r, border);
    if (selected) lcd.fillRoundRect(x + 5, y + 7, 5, h - 14, 2, th.style === 1 ? th.warn : th.accent);
    lcd.setTextSize(2); lcd.setTextColor(selected ? th.text : th.dim);
    lcd.drawString(th.modes[index], x + 18, y + 18);
  }
  function drawSidebar() {
    lcd.fillRect(0, HEADER_H, SIDEBAR_W, FOOTER_Y - HEADER_H, th.panel);
    lcd.drawFastVLine(SIDEBAR_W - 1, HEADER_H, FOOTER_Y - HEADER_H, th.accent);
    if (th.style === 2) for (let y = HEADER_H; y < FOOTER_Y; y += 3) lcd.drawFastHLine(0, y, SIDEBAR_W - 1, th.panel2);
    centeredText(th.sideTitle, SIDEBAR_W / 2, 88, 2, th.accent);
    for (let i = 0; i < 4; i++) drawSidebarItem(i);
  }
  function drawDecor() {
    if (th.style !== 1) return;
    const x0 = MAIN_X + 8, y0 = HEADER_H + 8, x1 = SCREEN_W - 9, y1 = FOOTER_Y - 9, L = 22;
    lcd.drawFastHLine(x0, y0, L, th.accent); lcd.drawFastVLine(x0, y0, L, th.accent);
    lcd.drawFastHLine(x1 - L, y0, L, th.accent); lcd.drawFastVLine(x1, y0, L, th.accent);
    lcd.drawFastHLine(x0, y1, L, th.accent); lcd.drawFastVLine(x0, y1 - L, L, th.accent);
    lcd.drawFastHLine(x1 - L, y1, L, th.accent); lcd.drawFastVLine(x1, y1 - L, L, th.accent);
  }

  // =====================================================
  // MENUES
  // =====================================================
  function drawMenuDescription() {
    lcd.fillRect(MAIN_X, HEADER_H, MAIN_W, FOOTER_Y - HEADER_H, th.bg);
    drawDecor();
    const i = state.menuSelection & 3;
    centeredText(th.nextGame, MAIN_CENTER_X, 90, 3, th.dim);
    panel(225, 140, 550, 220);
    centeredText(modeTitle(i), MAIN_CENTER_X, 165, 4, th.accent);
    centeredText(modeHeadline(i), MAIN_CENTER_X, i === 0 ? 220 : 225, i === 0 ? 5 : 4, modeHeadColor(i));
    centeredText(modeLine1(i), MAIN_CENTER_X, 285, 2, th.text);
    centeredText(modeLine2(i), MAIN_CENTER_X, 315, 2, th.dim);
    centeredText(th.start, MAIN_CENTER_X, 385, 2, th.warn);
  }

  function drawArenaMenu() {
    lcd.fillRect(0, HEADER_H, SCREEN_W, FOOTER_Y - HEADER_H, th.bg);
    const i = state.menuSelection & 3, cx = SCREEN_W / 2;
    lcd.fillTriangle(62, 192, 90, 168, 90, 216, th.accent);
    lcd.fillTriangle(738, 192, 710, 168, 710, 216, th.accent);
    panel(110, 88, 580, 208);
    drawModeIcon(i, 205, 192, 42, th.accent, th.panel);
    centeredText(modeTitle(i), 460, 140, 4, th.text);
    centeredText(modeHeadline(i), 460, 205, 3, modeHeadColor(i));
    const counter = (i + 1) + "/4";
    lcd.setTextSize(2); lcd.setTextColor(th.dim);
    lcd.drawString(counter, 690 - 18 - lcd.textWidth(counter), 100);
    for (let d = 0; d < 4; d++) {
      const x = cx + (d - 2) * 30 + 15;
      if (d === i) lcd.fillCircle(x, 318, 7, th.accent); else lcd.fillCircle(x, 318, 4, th.dark);
    }
    centeredText(modeLine1(i), cx, 345, 2, th.text);
    centeredText(modeLine2(i), cx, 372, 2, th.dim);
    centeredText(th.start, cx, 406, 2, th.warn);
  }

  const BN_MENU_W = 380, BN_MENU_H = 128;
  function drawBentoMenuCard(i) {
    const x = 12 + (i % 2) * (BN_MENU_W + 16), y = 76 + Math.floor(i / 2) * (BN_MENU_H + 12);
    const selected = i === (state.menuSelection & 3);
    lcd.fillRoundRect(x, y, BN_MENU_W, BN_MENU_H, th.radius, selected ? th.sel : th.panel);
    lcd.drawRoundRect(x, y, BN_MENU_W, BN_MENU_H, th.radius, selected ? th.accent : th.dark);
    if (selected) lcd.drawRoundRect(x + 1, y + 1, BN_MENU_W - 2, BN_MENU_H - 2, th.radius, th.accent);
    drawModeIcon(i, x + 58, y + 64, 30, selected ? th.text : th.dim, selected ? th.sel : th.panel);
    lcd.setTextSize(3); lcd.setTextColor(th.text);
    lcd.drawString(modeTitle(i), x + 110, y + 34);
    lcd.setTextSize(2); lcd.setTextColor(selected ? modeHeadColor(i) : th.dim);
    lcd.drawString(modeHeadline(i), x + 110, y + 76);
  }
  function drawBentoMenuDescription() {
    const i = state.menuSelection & 3;
    lcd.fillRect(0, 352, SCREEN_W, FOOTER_Y - 352, th.bg);
    centeredText(modeLine1(i), SCREEN_W / 2, 364, 2, th.text);
    centeredText(modeLine2(i), SCREEN_W / 2, 392, 2, th.dim);
  }
  function drawBentoMenu() {
    lcd.fillRect(0, HEADER_H, SCREEN_W, FOOTER_Y - HEADER_H, th.bg);
    for (let i = 0; i < 4; i++) drawBentoMenuCard(i);
    drawBentoMenuDescription();
  }
  function drawMenu() {
    switch (layoutIndex()) {
      case LY_ARENA: drawArenaMenu(); break;
      case LY_BENTO: drawBentoMenu(); break;
      default: drawMenuDescription(); break;
    }
    drawFooter("UP/DOWN: Auswahl | RESET: Info/QR", "OK: Start");
  }

  // =====================================================
  // CLASSIC SETUP
  // =====================================================
  function drawSetupValue() {
    const players = state.mode === MODE_CLASSIC_SETUP_PLAYERS;
    numberBox(bodyCx() - 215, 195, 430, 135, players ? state.playerCount : state.goalScore, th.warn, 14, players ? 1 : 3);
  }
  function drawClassicSetup() {
    const players = state.mode === MODE_CLASSIC_SETUP_PLAYERS;
    const cx = bodyCx();
    drawDecor();
    centeredText("CLASSIC SETUP", cx, 90, 3, th.accent);
    centeredText(players ? "ANZAHL SPIELER" : "ZIELPUNKTE", cx, 145, 3, th.text);
    panel(cx - 230, 185, 460, 155);
    drawSetupValue();
    centeredText("UP: mehr DOWN: weniger", cx, 370, 2, th.dim);
    drawFooter("RESET: Zurueck", players ? "OK: Weiter" : "OK: Spiel starten");
  }

  // =====================================================
  // FREIES SPIEL / CLASSIC / ZIELJAGD / ZEITDRUCK (Seitenleisten-Layouts)
  // =====================================================
  function drawFreeScore() { numberBox(270, 155, 460, 150, state.score, th.warn, 20); }
  function drawFreeGame() {
    drawDecor();
    centeredText("DEIN PUNKTESTAND", MAIN_CENTER_X, 95, 3, th.accent);
    panel(250, 140, 500, 185);
    drawFreeScore();
    centeredText("JEDER TREFFER ZAEHLT", MAIN_CENTER_X, 350, 2, th.dim);
    drawPlayFooter();
  }

  function drawClassicPlayerTitle() {
    lcd.fillRect(225, 82, 550, 45, th.bg);
    const title = playerTitleName(state.activePlayer);
    const size = (title.length * 24 <= 540) ? 4 : 3;
    centeredText(title, MAIN_CENTER_X, size === 4 ? 89 : 93, size, th.accent);
  }
  function drawClassicScore() { numberBox(280, 145, 440, 135, state.score, th.warn, 18); }
  function drawClassicGoal() {
    lcd.fillRect(280, 282, 440, 30, th.panel);
    centeredText("ZIEL: " + state.goalScore, MAIN_CENTER_X, 285, 3, th.text);
  }
  function drawPlayerRow() {
    lcd.fillRect(215, 330, 570, 65, th.bg);
    drawPlayerChips(MAIN_CENTER_X, 338, 106, 50, 8);
  }
  function drawClassicGame() {
    drawDecor();
    drawClassicPlayerTitle();
    panel(260, 135, 480, 185);
    drawClassicScore(); drawClassicGoal(); drawPlayerRow();
    drawPlayFooter();
  }

  function drawTargetCard(hole) {
    if (hole > 2) return;
    const x = 222 + hole * 190, center = x + 88;
    const active = hole === state.targetHole;
    const color = active ? th.good : th.bad;
    lcd.fillRoundRect(x, 145, 176, 145, th.radius + 2, th.panel);
    lcd.drawRoundRect(x, 145, 176, 145, th.radius + 2, color);
    if (active) lcd.drawRoundRect(x + 3, 148, 170, 139, th.radius, color);
    centeredText(String((hole + 1) * 10), center, 173, 7, color);
    centeredText(active ? "DEIN ZIEL" : "PUNKTE", center, 255, 2, active ? th.good : th.dim);
  }
  function drawTargetStats() {
    lcd.fillRect(220, 320, 560, 45, th.bg);
    centeredText("TREFFER: " + state.targetHits + " PUNKTE: " + state.score, MAIN_CENTER_X, 330, 3, th.warn);
  }
  function drawTargetGame() {
    drawDecor();
    centeredText("TREFFE DAS GRUENE LOCH", MAIN_CENTER_X, 95, 3, th.accent);
    for (let i = 0; i < 3; i++) drawTargetCard(i);
    drawTargetStats();
    drawPlayFooter();
  }

  function drawTimeValue() {
    lcd.setTextSize(3);
    lcd.setTextColor(state.secondsLeft > 30 ? th.text : th.bad, th.bg);
    const text = th.timeLabel + " " + fmtTime(state.secondsLeft);
    lcd.fillRect(MAIN_X + 20, 88, MAIN_W - 40, 30, th.bg);
    const width = lcd.textWidth(text);
    lcd.drawString(text, MAIN_CENTER_X - idiv(width, 2), 93);
  }
  function drawTimeScore() { numberBox(270, 155, 460, 145, state.score, th.warn, 18); }
  function drawTimeBar() {
    const X = 250, Y = 353, W = 500, H = 18;
    let remaining = state.secondsLeft;
    if (remaining > configuredTimeSeconds) remaining = configuredTimeSeconds;
    const filledWidth = Math.floor((W * remaining) / configuredTimeSeconds);
    lcd.fillRect(X + filledWidth, Y, W - filledWidth, H, th.panel);
    if (filledWidth > 0) lcd.fillRect(X, Y, filledWidth, H, remaining > 30 ? th.good : th.bad);
  }
  function drawTimeGame() {
    drawDecor();
    drawTimeValue();
    panel(250, 140, 500, 185, th.warn);
    drawTimeScore();
    centeredText("PUNKTE", MAIN_CENTER_X, 302, 2, th.text);
    panel(240, 343, 520, 38, th.text);
    drawTimeBar();
    if (state.record > 0) centeredText("REKORD: " + state.record, MAIN_CENTER_X, 384, 2, th.dim);
    drawPlayFooter();
  }

  // =====================================================
  // ARENA
  // =====================================================
  const AR_SCORE_X = 170, AR_SCORE_Y = 110, AR_DISC_Y = 330, AR_DISC_R = 42;
  const arDiscX = i => 210 + i * 190;

  function drawArenaTop() {
    const cx = SCREEN_W / 2;
    lcd.fillRect(0, 66, SCREEN_W, 40, th.bg);
    switch (state.mode) {
      case MODE_FREE: centeredText("DEIN PUNKTESTAND", cx, 78, 3, th.accent); break;
      case MODE_CLASSIC_PLAYING: drawPlayerChips(cx, 70, 110, 32, 6); break;
      case MODE_TARGET_HUNT: centeredText("TREFFE DAS GRUENE LOCH", cx, 78, 3, th.accent); break;
      case MODE_TIME_ATTACK:
        centeredText(th.timeLabel + " " + fmtTime(state.secondsLeft), cx, 78, 3, state.secondsLeft > 30 ? th.text : th.bad);
        break;
      default: break;
    }
  }
  function drawArenaScore() { numberBox(AR_SCORE_X, AR_SCORE_Y, NUMBER_BUFFER_W, NUMBER_BUFFER_H, state.score, th.warn, 18, 3, th.bg); }

  function drawHoleDiscs() {
    const hunt = state.mode === MODE_TARGET_HUNT;
    for (let i = 0; i < 3; i++) {
      const cx = arDiscX(i), cy = AR_DISC_Y, r = AR_DISC_R;
      const isTarget = hunt && state.targetHole === i;
      const flashing = hitActive && hitHole === i;
      let col = HOLE_RGB[i];
      if (hunt) col = isTarget ? th.good : th.dark;
      lcd.fillRect(cx - r - 8, cy - r - 8, 2 * r + 16, 2 * r + 16, th.bg);
      let numberColor;
      if (flashing) {
        lcd.fillCircle(cx, cy, r + 4, hitCorrect ? col : th.bad);
        numberColor = th.bg;
      } else {
        const thickness = isTarget ? 9 : 5;
        lcd.fillCircle(cx, cy, r, col);
        lcd.fillCircle(cx, cy, r - thickness, th.panel);
        numberColor = (hunt && !isTarget) ? th.dim : col;
      }
      centeredText(String((i + 1) * 10), cx, cy - 16, 4, numberColor);
    }
  }
  function drawArenaStrip() {
    const cx = SCREEN_W / 2;
    lcd.fillRect(0, 380, SCREEN_W, FOOTER_Y - 380, th.bg);
    switch (state.mode) {
      case MODE_FREE: centeredText("JEDER TREFFER ZAEHLT", cx, 398, 2, th.dim); break;
      case MODE_CLASSIC_PLAYING:
        centeredText("ZIEL: " + state.goalScore, cx, 384, 2, th.text);
        drawBar(140, 406, 520, 14, state.score, state.goalScore, th.good);
        break;
      case MODE_TARGET_HUNT:
        centeredText("TREFFER: " + state.targetHits + "   PUNKTE: " + state.score, cx, 398, 2, th.warn);
        break;
      case MODE_TIME_ATTACK: {
        let remaining = state.secondsLeft;
        if (remaining > configuredTimeSeconds) remaining = configuredTimeSeconds;
        if (state.record > 0) centeredText("REKORD: " + state.record, cx, 384, 2, th.dim);
        drawBar(140, 406, 520, 14, remaining, configuredTimeSeconds, remaining > 30 ? th.good : th.bad);
        break;
      }
      default: break;
    }
  }
  function drawArenaPlay() {
    drawArenaTop(); drawArenaScore();
    centeredText("PUNKTE", SCREEN_W / 2, 266, 2, th.dim);
    drawHoleDiscs(); drawArenaStrip(); drawPlayFooter();
  }
  function updateArenaPlay() {
    const d = drawnState;
    switch (state.mode) {
      case MODE_MENU: if (state.menuSelection !== d.menuSelection) drawArenaMenu(); break;
      case MODE_FREE: if (state.score !== d.score) drawArenaScore(); break;
      case MODE_CLASSIC_PLAYING:
        if (state.activePlayer !== d.activePlayer || state.playerCount !== d.playerCount) drawArenaTop();
        if (state.score !== d.score) drawArenaScore();
        if (state.score !== d.score || state.goalScore !== d.goalScore) drawArenaStrip();
        break;
      case MODE_TARGET_HUNT:
        if (state.targetHole !== d.targetHole) drawHoleDiscs();
        if (state.score !== d.score) drawArenaScore();
        if (state.score !== d.score || state.targetHits !== d.targetHits) drawArenaStrip();
        break;
      case MODE_TIME_ATTACK:
        if (state.secondsLeft !== d.secondsLeft) { drawArenaTop(); drawArenaStrip(); }
        if (state.score !== d.score) drawArenaScore();
        break;
      default: break;
    }
  }

  // =====================================================
  // BENTO
  // =====================================================
  const BN_SCORE_X = 12, BN_SCORE_Y = 76, BN_SCORE_W = 486, BN_SCORE_H = 214;
  const BN_COL_X = 510, BN_COL_W = 278, BN_CARD_H = 100, BN_CARD_A_Y = 76, BN_CARD_B_Y = 190;
  const BN_HOLE_Y = 302, BN_HOLE_W = 250, BN_HOLE_H = 124;
  const bnHoleX = i => 12 + i * 263;

  function bentoFrame(x, y, w, h, label) {
    lcd.fillRoundRect(x, y, w, h, th.radius, th.panel);
    lcd.drawRoundRect(x, y, w, h, th.radius, th.dark);
    lcd.setTextSize(2); lcd.setTextColor(th.dim);
    lcd.drawString(label, x + 16, y + 11);
  }
  function bentoValue(y, text, color) {
    lcd.fillRect(BN_COL_X + 4, y + 32, BN_COL_W - 8, 52, th.panel);
    centeredText(text, BN_COL_X + idiv(BN_COL_W, 2), y + 40, 5, color);
  }
  function bentoBar(y, value, maxValue, color) { drawBar(BN_COL_X + 16, y + BN_CARD_H - 14, BN_COL_W - 32, 8, value, maxValue, color); }
  function drawBentoScore() { numberBox(BN_SCORE_X + 13, BN_SCORE_Y + 44, NUMBER_BUFFER_W, NUMBER_BUFFER_H, state.score, th.warn, 18); }
  function drawBentoFrames() {
    bentoFrame(BN_SCORE_X, BN_SCORE_Y, BN_SCORE_W, BN_SCORE_H, "PUNKTE");
    let labelA = "", labelB = "";
    switch (state.mode) {
      case MODE_FREE: labelA = "LETZTER TREFFER"; labelB = "MODUS"; break;
      case MODE_CLASSIC_PLAYING: labelA = "SPIELER"; labelB = "ZIEL"; break;
      case MODE_TARGET_HUNT: labelA = "ZIEL-LOCH"; labelB = "TREFFER"; break;
      case MODE_TIME_ATTACK: labelA = th.timeLabel; labelB = "REKORD"; break;
      default: break;
    }
    bentoFrame(BN_COL_X, BN_CARD_A_Y, BN_COL_W, BN_CARD_H, labelA);
    bentoFrame(BN_COL_X, BN_CARD_B_Y, BN_COL_W, BN_CARD_H, labelB);
  }
  function drawBentoValues() {
    switch (state.mode) {
      case MODE_FREE:
        bentoValue(BN_CARD_A_Y, lastHitValid ? "+" + lastHitValue : "-", th.good);
        bentoValue(BN_CARD_B_Y, "FREI", th.accent);
        break;
      case MODE_CLASSIC_PLAYING:
        bentoValue(BN_CARD_A_Y, playerNames[state.activePlayer].length ? playerChipName(state.activePlayer)
                                : (state.activePlayer + 1) + " / " + state.playerCount, th.accent);
        bentoValue(BN_CARD_B_Y, String(state.goalScore), th.text);
        bentoBar(BN_CARD_B_Y, state.score, state.goalScore, th.good);
        break;
      case MODE_TARGET_HUNT:
        bentoValue(BN_CARD_A_Y, String((state.targetHole + 1) * 10), th.good);
        bentoValue(BN_CARD_B_Y, String(state.targetHits), th.warn);
        break;
      case MODE_TIME_ATTACK: {
        const clock = fmtTime(state.secondsLeft);
        let remaining = state.secondsLeft;
        if (remaining > configuredTimeSeconds) remaining = configuredTimeSeconds;
        const color = remaining > 30 ? th.text : th.bad;
        bentoValue(BN_CARD_A_Y, clock, color);
        bentoBar(BN_CARD_A_Y, remaining, configuredTimeSeconds, remaining > 30 ? th.good : th.bad);
        bentoValue(BN_CARD_B_Y, state.record > 0 ? String(state.record) : "-", th.warn);
        break;
      }
      default: break;
    }
  }
  function drawBentoHoles() {
    const hunt = state.mode === MODE_TARGET_HUNT;
    for (let i = 0; i < 3; i++) {
      const x = bnHoleX(i), y = BN_HOLE_Y;
      const isTarget = hunt && state.targetHole === i;
      const flashing = hitActive && hitHole === i;
      let col = HOLE_RGB[i];
      if (hunt) col = isTarget ? th.good : th.dark;
      let label = "PUNKTE", labelColor = th.dim, fill = th.panel, numberColor = col;
      if (flashing) {
        fill = hitCorrect ? col : th.bad; numberColor = th.bg;
        label = hitCorrect ? "TREFFER!" : "FALSCH"; labelColor = th.bg;
      } else if (isTarget) {
        label = "ZIEL"; labelColor = th.good;
      } else if (hunt) {
        numberColor = th.dim;
      }
      lcd.fillRoundRect(x, y, BN_HOLE_W, BN_HOLE_H, th.radius, fill);
      lcd.drawRoundRect(x, y, BN_HOLE_W, BN_HOLE_H, th.radius, flashing ? fill : col);
      if (isTarget && !flashing) {
        lcd.drawRoundRect(x + 1, y + 1, BN_HOLE_W - 2, BN_HOLE_H - 2, th.radius, col);
        lcd.drawRoundRect(x + 2, y + 2, BN_HOLE_W - 4, BN_HOLE_H - 4, th.radius, col);
      }
      centeredText(String((i + 1) * 10), x + idiv(BN_HOLE_W, 2), y + 22, 7, numberColor);
      centeredText(label, x + idiv(BN_HOLE_W, 2), y + 92, 2, labelColor);
    }
  }
  function drawBentoPlay() { drawBentoFrames(); drawBentoScore(); drawBentoValues(); drawBentoHoles(); drawPlayFooter(); }
  function updateBentoPlay() {
    const d = drawnState;
    if (state.mode === MODE_MENU) {
      if (state.menuSelection !== d.menuSelection) {
        drawBentoMenuCard(d.menuSelection & 3); drawBentoMenuCard(state.menuSelection & 3); drawBentoMenuDescription();
      }
      return;
    }
    if (state.score !== d.score) drawBentoScore();
    if (state.targetHole !== d.targetHole) drawBentoHoles();
    if (state.score !== d.score || state.activePlayer !== d.activePlayer || state.playerCount !== d.playerCount ||
        state.goalScore !== d.goalScore || state.targetHole !== d.targetHole || state.targetHits !== d.targetHits ||
        state.secondsLeft !== d.secondsLeft || state.record !== d.record) drawBentoValues();
  }

  // =====================================================
  // SPIELENDE
  // =====================================================
  function drawFinalScore() { numberBox(bodyCx() - 230, 240, 460, 100, state.score, th.warn, 13); }
  function drawGameOverRecord() {
    const cx = bodyCx();
    lcd.fillRect(cx - 250, 342, 500, 24, th.panel);
    if (state.winnerPlayer !== WINNER_TIME_ATTACK) return;
    if (state.newRecord) centeredText("NEUER REKORD!", cx, 346, 2, th.warn);
    else if (state.record > 0) centeredText("REKORD: " + state.record, cx, 346, 2, th.dim);
  }
  function drawGameOver() {
    const cx = bodyCx();
    drawDecor();
    centeredText("SPIELENDE", cx, 90, 4, th.warn);
    panel(cx - 270, 150, 540, 220, th.warn);
    let title;
    if (state.winnerPlayer < 5) title = playerTitleName(state.winnerPlayer) + " GEWINNT!";
    else if (state.winnerPlayer === WINNER_TIME_ATTACK) title = "ZEIT ABGELAUFEN!";
    else title = "RUNDE BEENDET";
    centeredText(title, cx, 180, (title.length * 18 <= 500) ? 3 : 2, th.good);
    centeredText("ENDSTAND", cx, 222, 2, th.dim);
    drawFinalScore(); drawGameOverRecord();
    drawFooter("RESET: Hauptmenue", "OK: Hauptmenue");
  }

  // =====================================================
  // TREFFERHINWEIS
  // =====================================================
  function drawHitBadge() {
    const visible = hitActive;
    let text = "";
    if (visible) text = hitCorrect ? "+" + hitValue + " PUNKTE" : "FALSCHES LOCH";
    const color = hitCorrect ? th.good : th.bad;
    // Sprite: Hintergrund fuellen, Badge zeichnen, auf (BADGE_X, BADGE_Y) schieben
    lcd.fillRect(BADGE_X, BADGE_Y, BADGE_W, BADGE_H, th.bg);
    if (visible) {
      lcd.fillRoundRect(BADGE_X, BADGE_Y, BADGE_W, BADGE_H, 8, th.panel);
      lcd.drawRoundRect(BADGE_X, BADGE_Y, BADGE_W, BADGE_H, 8, color);
      lcd.setClipRect(BADGE_X, BADGE_Y, BADGE_W, BADGE_H);
      lcd.setTextSize(2); lcd.setTextColor(color);
      const width = lcd.textWidth(text);
      lcd.drawString(text, BADGE_X + idiv(BADGE_W - width, 2), BADGE_Y + 8);
      lcd.clearClipRect();
    }
  }
  function refreshHit() {
    hitDirty = false;
    if (!isPlayingScreen()) return;
    switch (layoutIndex()) {
      case LY_ARENA: drawHoleDiscs(); break;
      case LY_BENTO: drawBentoHoles(); if (state.mode === MODE_FREE) drawBentoValues(); break;
      default: drawHitBadge(); break;
    }
  }
  function startHit(hole, value, correct) {
    hitHole = hole; hitValue = value; hitCorrect = correct;
    hitStartedAt = millis(); hitActive = true; hitDirty = true;
    if (correct) { lastHitValue = value; lastHitValid = true; }
  }

  // =====================================================
  // EINSTELLUNGEN
  // =====================================================
  function settingValue(s, i) {
    switch (i) {
      case 0: return s.sOuter + " %";
      case 1: return s.sHole + " %";
      case 2: return (s.sFlags & 1) ? "EIN" : "AUS";
      case 3: return (s.sFlags & 2) ? "EIN" : "AUS";
      case 4: return (s.sFlags & 4) ? "EIN" : "AUS";
      case 5: return (s.sHitFlash * 100) + " ms";
      case 6: return (s.sCooldown * 100) + " ms";
      case 7: return s.timeSec + " s";
      case 8: return s.sStandby === 0 ? "AUS" : (s.sStandby * 10) + " s";
      default: return (s.layout + 1) + " " + THEMES[s.layout % LAYOUT_COUNT].layoutName;
    }
  }
  const SETTING_NAMES = ["Helligkeit Aussen", "Helligkeit Loecher", "Aussen-LEDs", "Loch-LEDs", "Effekte / Animation",
                         "Treffer-Leuchtdauer", "Sperrzeit pro Loch", "Zeitdruck-Dauer", "Standby nach", "Display-Layout"];
  function drawSettingRow(i) {
    const editing = (state.sFlags & 8) !== 0;
    const r = th.radius > 6 ? 6 : th.radius;
    const y = 74 + i * 31;
    const selected = state.menuSelection === i;
    lcd.fillRoundRect(35, y, 730, 28, r, selected ? th.sel : th.panel);
    if (selected) lcd.drawRoundRect(35, y, 730, 28, r, editing ? th.warn : th.accent);
    lcd.setTextSize(2); lcd.setTextColor(selected ? th.text : th.dim);
    lcd.drawString(SETTING_NAMES[i], 50, y + 6);
    const value = settingValue(state, i);
    lcd.setTextColor(selected ? th.warn : th.accent);
    lcd.drawString(value, 750 - lcd.textWidth(value), y + 6);
    if (i < 2) {
      const pct = (i === 0) ? state.sOuter : state.sHole;
      lcd.drawRect(430, y + 9, 154, 10, selected ? th.text : th.dark);
      lcd.fillRect(432, y + 11, idiv(150 * pct, 100), 6, selected ? th.warn : th.accent);
    }
  }
  function drawSettingsHint() {
    const editing = (state.sFlags & 8) !== 0;
    lcd.fillRect(0, 398, SCREEN_W, 24, th.bg);
    centeredText(editing ? "BEARBEITEN: UP(B) mehr / DOWN(C) weniger" : "AUSWAHL: UP(B) / DOWN(C)", 400, 401, 2, th.dim);
  }
  function drawSettings() {
    lcd.fillRect(0, HEADER_H, SCREEN_W, FOOTER_Y - HEADER_H, th.bg);
    for (let i = 0; i < SETTING_COUNT; i++) drawSettingRow(i);
    drawSettingsHint();
    drawFooter("OK(A): Bearbeiten / Bestaetigen", "RESET(D): Speichern + Zurueck");
  }
  function updateSettings() {
    const editingChanged = (state.sFlags & 8) !== (drawnState.sFlags & 8);
    for (let i = 0; i < SETTING_COUNT; i++) {
      const selNow = state.menuSelection === i, selBefore = drawnState.menuSelection === i;
      if (selNow !== selBefore || (editingChanged && selNow) || settingValue(state, i) !== settingValue(drawnState, i)) drawSettingRow(i);
    }
    if (editingChanged) drawSettingsHint();
  }

  // =====================================================
  // INFO / QR / BILDER
  // =====================================================
  const IMG_SCALE = 2, IMG_DRAW = IMG_W * IMG_SCALE;
  function infoPageCountLocal() { let n = 2; for (let s = 0; s < IMG_SLOTS; s++) if (imgs[s].have) n++; return n; }
  function imgSlotForPage(page) {
    if (page < 2) return -1;
    let n = page - 2;
    for (let s = 0; s < IMG_SLOTS; s++) { if (!imgs[s].have) continue; if (n === 0) return s; n--; }
    return -1;
  }
  function wrapText(text, x, y, maxChars, size, color) {
    lcd.setTextSize(size); lcd.setTextColor(color);
    let line = "", len = 0, p = 0;
    const T = text, n = T.length;
    while (p < n) {
      let e = p;
      while (e < n && T[e] !== " ") e++;
      const wordLen = e - p;
      if (len > 0 && len + 1 + wordLen > maxChars) {
        lcd.drawString(line, x, y);
        y += 8 * size + 8; line = ""; len = 0;
      }
      if (len > 0 && len < 47) { line += " "; len++; }
      for (let i = 0; i < wordLen && len < 47; i++) { line += T[p + i]; len++; }
      p = e;
      while (p < n && T[p] === " ") p++;
    }
    if (len > 0) { lcd.drawString(line, x, y); y += 8 * size + 8; }
    return y;
  }
  function fitText(text, x, y, maxW, maxSize, color) {
    let size = maxSize;
    lcd.setTextSize(size);
    while (size > 1 && lcd.textWidth(text) > maxW) { size--; lcd.setTextSize(size); }
    lcd.setTextColor(color);
    lcd.drawString(text, x, y);
  }
  function drawQrBox(x, y, size, data) {
    lcd.fillRect(x, y, size, size, TFT_WHITE);
    lcd.qrcode(data, x + 18, y + 18, size - 36, 1);
  }
  function drawBitImage(bits, x0, y0, scale) {
    lcd.fillRect(x0, y0, IMG_W * scale, IMG_H * scale, TFT_WHITE);
    for (let row = 0; row < IMG_H; row++) {
      const base = row * IMG_ROW_BYTES;
      let runStart = -1;
      for (let col = 0; col <= IMG_W; col++) {
        const on = col < IMG_W && ((bits[base + (col >> 3)] >> (7 - (col & 7))) & 1);
        if (on && runStart < 0) runStart = col;
        else if (!on && runStart >= 0) {
          lcd.fillRect(x0 + runStart * scale, y0 + row * scale, (col - runStart) * scale, scale, TFT_BLACK);
          runStart = -1;
        }
      }
    }
  }
  function drawInfoPageCounter(x, y, page, pages) {
    lcd.setTextSize(2); lcd.setTextColor(th.dim);
    lcd.drawString((page + 1) + " / " + pages, x, y);
  }
  function drawInfoQrPage(page, pages) {
    const side = sidebarLayout();
    const qx = side ? 215 : 60, qy = 84, qs = 340;
    const tx = qx + qs + 20, tw = SCREEN_W - 14 - tx, chars = idiv(tw, 12);
    if (page === 0) {
      drawQrBox(qx, qy, qs, "WIFI:T:WPA;S:" + wifiSsid + ";P:" + wifiPass + ";;");
      lcd.setTextSize(2); lcd.setTextColor(th.accent); lcd.drawString("SCHRITT 1", tx, 90);
      lcd.setTextSize(4); lcd.setTextColor(th.text); lcd.drawString("WLAN", tx, 118);
      wrapText("Scannen, um dich mit dem Spiel zu verbinden.", tx, 168, chars, 2, th.dim);
      lcd.setTextSize(2); lcd.setTextColor(th.dim); lcd.drawString("NAME", tx, 290);
      fitText(wifiSsid, tx, 312, tw, 2, th.warn);
      lcd.setTextSize(2); lcd.setTextColor(th.dim); lcd.drawString("PASSWORT", tx, 346);
      fitText(wifiPass, tx, 368, tw, 2, th.warn);
    } else {
      drawQrBox(qx, qy, qs, "http://" + WEB_ADDRESS);
      lcd.setTextSize(2); lcd.setTextColor(th.accent); lcd.drawString("SCHRITT 2", tx, 90);
      lcd.setTextSize(4); lcd.setTextColor(th.text); lcd.drawString("SEITE", tx, 118);
      wrapText("Danach scannen oder die Adresse im Browser eingeben.", tx, 168, chars, 2, th.dim);
      lcd.setTextSize(2); lcd.setTextColor(th.dim); lcd.drawString("ADRESSE", tx, 290);
      fitText(WEB_ADDRESS, tx, 312, tw, 2, th.warn);
    }
    drawInfoPageCounter(tx, 400, page, pages);
  }
  function drawInfoImagePage(page, pages) {
    const side = sidebarLayout();
    const ix = SCREEN_W - 14 - IMG_DRAW, iy = 78;
    const tx = side ? 214 : 30, tw = ix - 16 - tx;
    const slot = imgSlotForPage(page);
    lcd.setTextSize(2); lcd.setTextColor(th.accent); lcd.drawString("BILD", tx, 90);
    if (slot < 0) {
      lcd.fillRect(ix, iy, IMG_DRAW, IMG_DRAW, th.panel);
      lcd.drawRect(ix, iy, IMG_DRAW, IMG_DRAW, th.dark);
      centeredText("BILD WIRD", ix + idiv(IMG_DRAW, 2), iy + idiv(IMG_DRAW, 2) - 24, 3, th.dim);
      centeredText("UEBERTRAGEN...", ix + idiv(IMG_DRAW, 2), iy + idiv(IMG_DRAW, 2) + 8, 3, th.dim);
    } else {
      drawBitImage(imgs[slot].bits, ix, iy, IMG_SCALE);
      if (imgs[slot].name.length) wrapText(imgs[slot].name, tx, 124, idiv(tw, 18), 3, th.text);
    }
    drawInfoPageCounter(tx, 400, page, pages);
  }
  function drawInfo() {
    if (sidebarLayout()) lcd.fillRect(MAIN_X, HEADER_H, MAIN_W, FOOTER_Y - HEADER_H, th.bg);
    else lcd.fillRect(0, HEADER_H, SCREEN_W, FOOTER_Y - HEADER_H, th.bg);
    drawDecor();
    const pages = infoPageCountLocal();
    const page = state.menuSelection;
    if (page >= pages && page >= 2) drawInfoImagePage(page, page + 1);
    else if (page < 2) drawInfoQrPage(page, pages);
    else drawInfoImagePage(page, pages);
    drawFooter("UP/DOWN/OK: Seite", "RESET: Zurueck");
  }

  // =====================================================
  // KOMPLETTER BILDSCHIRMAUFBAU / TEILAKTUALISIERUNGEN
  // =====================================================
  function drawPlaying() {
    switch (layoutIndex()) {
      case LY_ARENA: drawArenaPlay(); return;
      case LY_BENTO: drawBentoPlay(); return;
      default: break;
    }
    switch (state.mode) {
      case MODE_FREE: drawFreeGame(); break;
      case MODE_CLASSIC_PLAYING: drawClassicGame(); break;
      case MODE_TARGET_HUNT: drawTargetGame(); break;
      case MODE_TIME_ATTACK: drawTimeGame(); break;
      default: break;
    }
  }
  function drawFullScreen() {
    th = THEMES[state.layout < LAYOUT_COUNT ? state.layout : 0];
    lcd.clearClipRect();
    lcd.fillScreen(th.bg);
    drawHeader();
    if (sidebarLayout()) drawSidebar();
    if (!haveState) {
      centeredText("WARTE AUF MAIN-ESP", bodyCx(), 190, 3, th.text);
      centeredText("UART-Verbindung wird aufgebaut", bodyCx(), 245, 2, th.dim);
      drawFooter("CrowPanel bereit", "Bitte warten");
      screenDrawn = true;
      return;
    }
    switch (state.mode) {
      case MODE_SETTINGS: drawSettings(); break;
      case MODE_INFO: drawInfo(); break;
      case MODE_MENU: drawMenu(); break;
      case MODE_CLASSIC_SETUP_PLAYERS: case MODE_CLASSIC_SETUP_TARGET: drawClassicSetup(); break;
      case MODE_GAME_OVER: drawGameOver(); break;
      default: drawPlaying(); break;
    }
    drawnState = Object.assign({}, state);
    screenDrawn = true;
    hitDirty = true;
  }
  function updateSidebarPlay() {
    const d = drawnState;
    switch (state.mode) {
      case MODE_MENU:
        if (state.menuSelection !== d.menuSelection) { drawSidebarItem(d.menuSelection); drawSidebarItem(state.menuSelection); drawMenuDescription(); }
        break;
      case MODE_FREE: if (state.score !== d.score) drawFreeScore(); break;
      case MODE_CLASSIC_PLAYING:
        if (state.activePlayer !== d.activePlayer) { drawClassicPlayerTitle(); drawPlayerRow(); }
        if (state.playerCount !== d.playerCount) drawPlayerRow();
        if (state.score !== d.score) drawClassicScore();
        if (state.goalScore !== d.goalScore) drawClassicGoal();
        break;
      case MODE_TARGET_HUNT:
        if (state.targetHole !== d.targetHole) { drawTargetCard(d.targetHole); drawTargetCard(state.targetHole); }
        if (state.targetHits !== d.targetHits || state.score !== d.score) drawTargetStats();
        break;
      case MODE_TIME_ATTACK:
        if (state.secondsLeft !== d.secondsLeft) { drawTimeValue(); drawTimeBar(); }
        if (state.score !== d.score) drawTimeScore();
        break;
      default: break;
    }
  }
  function updateScreen() {
    if (!haveState) return;
    if (!screenDrawn || state.mode !== drawnState.mode || state.layout !== drawnState.layout) {
      hitActive = false; lastHitValid = false;
      drawFullScreen();
      stateDirty = false;
      return;
    }
    if (isPlayingScreen() && (state.score < drawnState.score || state.activePlayer !== drawnState.activePlayer)) {
      hitActive = false; hitDirty = true;
      if (state.score < drawnState.score) lastHitValid = false;
    }
    switch (state.mode) {
      case MODE_SETTINGS: updateSettings(); break;
      case MODE_INFO:
        if (infoDirty || state.menuSelection !== drawnState.menuSelection) { infoDirty = false; drawInfo(); }
        break;
      case MODE_CLASSIC_SETUP_PLAYERS: if (state.playerCount !== drawnState.playerCount) drawSetupValue(); break;
      case MODE_CLASSIC_SETUP_TARGET: if (state.goalScore !== drawnState.goalScore) drawSetupValue(); break;
      case MODE_GAME_OVER:
        if (state.winnerPlayer !== drawnState.winnerPlayer) {
          if (sidebarLayout()) drawSidebar();
          drawGameOver();
        } else {
          if (state.score !== drawnState.score) drawFinalScore();
          if (state.record !== drawnState.record || state.newRecord !== drawnState.newRecord) drawGameOverRecord();
        }
        break;
      default:
        switch (layoutIndex()) {
          case LY_ARENA: updateArenaPlay(); break;
          case LY_BENTO: updateBentoPlay(); break;
          default: updateSidebarPlay(); break;
        }
        break;
    }
    drawnState = Object.assign({}, state);
    stateDirty = false;
  }

  // =====================================================
  // UART-CALLBACK
  // =====================================================
  let gotConfig = false;
  function forceRedraw() { screenDrawn = false; stateDirty = true; }

  function onMessage(type, payload) {
    const len = payload.length;
    switch (type) {
      case MSG.PING: break;

      case MSG.GAME_STATE: {
        if (len !== LINK_STATE_LEN) return;
        const next = newGS();
        next.mode = payload[0];
        if (next.mode > MODE_INFO) return;
        next.record = readU16(payload, 12);
        next.newRecord = payload[14] & 1;
        let newTime = configuredTimeSeconds;

        if (next.mode === MODE_SETTINGS) {
          next.menuSelection = payload[1];
          next.sOuter = payload[4]; next.sHole = payload[5]; next.sFlags = payload[6]; next.layout = payload[7];
          next.sHitFlash = payload[8]; next.timeSec = payload[9]; next.sCooldown = payload[10]; next.sStandby = payload[11];
          if (next.menuSelection >= SETTING_COUNT || next.sOuter > 100 || next.sHole > 100 ||
              next.layout >= LAYOUT_COUNT || next.sHitFlash < 1 || next.sHitFlash > 30 ||
              next.timeSec < 10 || next.timeSec > 240 || next.sCooldown > 20 || next.sStandby > 30) return;
          newTime = next.timeSec;
          next.playerCount = 1; next.activePlayer = 0;
        } else {
          next.menuSelection = payload[1]; next.playerCount = payload[2]; next.activePlayer = payload[3];
          next.score = readU16(payload, 4); next.goalScore = readU16(payload, 6);
          next.targetHole = payload[8] & 0x0F; next.layout = payload[8] >> 4;
          next.secondsLeft = payload[9]; next.targetHits = payload[10];
          if (next.playerCount < 1 || next.playerCount > 5 || next.activePlayer >= next.playerCount ||
              next.menuSelection > (next.mode === MODE_INFO ? 5 : 3) || next.targetHole > 2 || next.layout >= LAYOUT_COUNT ||
              next.secondsLeft > 240) return;
          if (next.mode === MODE_GAME_OVER) {
            next.winnerPlayer = payload[11];
          } else {
            next.winnerPlayer = 255;
            if (payload[11] < 10 || payload[11] > 240) return;
            newTime = payload[11];
          }
          next.timeSec = newTime;
        }
        configuredTimeSeconds = newTime;
        if (next.mode === MODE_GAME_OVER) next.timeSec = configuredTimeSeconds;

        if (!haveState || !gsEqual(next, state)) {
          const firstState = !haveState;
          state = next; haveState = true; stateDirty = true;
          switch (state.mode) {
            case MODE_FREE: lastPlayedMode = 0; break;
            case MODE_CLASSIC_SETUP_PLAYERS: case MODE_CLASSIC_SETUP_TARGET: case MODE_CLASSIC_PLAYING: lastPlayedMode = 1; break;
            case MODE_TARGET_HUNT: lastPlayedMode = 2; break;
            case MODE_TIME_ATTACK: lastPlayedMode = 3; break;
            default: break;
          }
          if (firstState) screenDrawn = false;
        }
        break;
      }

      case MSG.SCORE_EVENT:
        if (len === 4 && payload[0] < 3) startHit(payload[0], readU16(payload, 1), payload[3] !== 0);
        break;

      case MSG.GAME_OVER: break;

      case MSG.NAMES: {
        if (len !== 5 * 8) break;
        const next = [];
        for (let i = 0; i < 5; i++) {
          let s = "";
          for (let k = 0; k < 8; k++) {
            const c = payload[i * 8 + k];
            if (!(c >= 32 && c < 127)) break;
            s += String.fromCharCode(c);
          }
          next.push(s);
        }
        gotConfig = true;
        if (next.join("\u0001") !== playerNames.join("\u0001")) {
          playerNames = next;
          if (haveState && (state.mode === MODE_CLASSIC_PLAYING || state.mode === MODE_GAME_OVER)) forceRedraw();
        }
        break;
      }

      case MSG.COLORS: {
        if (len !== 9) break;
        const next = [0, 1, 2].map(h => rgb(payload[h * 3], payload[h * 3 + 1], payload[h * 3 + 2]));
        if (next.join() !== HOLE_RGB.join()) {
          HOLE_RGB = next;
          if (haveState) forceRedraw();
        }
        break;
      }

      case MSG.WIFI: {
        if (len < 3) break;
        let a = 0;
        while (a < len && payload[a] !== 0) a++;
        if (a === 0 || a >= len - 1 || a >= 34) break;
        const b = a + 1;
        let e = b;
        while (e < len && payload[e] !== 0) e++;
        if (e - b >= 66) break;
        const ssid = String.fromCharCode(...payload.slice(0, a));
        const pass = String.fromCharCode(...payload.slice(b, e));
        if (ssid !== wifiSsid || pass !== wifiPass) {
          wifiSsid = ssid; wifiPass = pass;
          if (haveState && state.mode === MODE_INFO) { infoDirty = true; stateDirty = true; }
        }
        break;
      }

      case MSG.IMG_BEGIN:
        if (len === 1 + IMG_NAME_LEN && payload[0] < IMG_SLOTS) {
          const s = imgs[payload[0]];
          s.have = false; s.bits.fill(0);
          let nm = "";
          for (let k = 0; k < IMG_NAME_LEN; k++) { const c = payload[1 + k]; if (c === 0) break; nm += String.fromCharCode(c); }
          s.name = nm;
        }
        break;
      case MSG.IMG_DATA:
        if (len > 3 && payload[0] < IMG_SLOTS) {
          const off = readU16(payload, 1), n = len - 3;
          if (off + n <= IMG_BYTES) imgs[payload[0]].bits.set(payload.subarray(3, 3 + n), off);
        }
        break;
      case MSG.IMG_END:
        if (len === 1 && payload[0] < IMG_SLOTS) {
          imgs[payload[0]].have = true;
          if (haveState && state.mode === MODE_INFO) { infoDirty = true; stateDirty = true; }
        }
        break;
      case MSG.IMG_DEL:
        if (len === 1 && payload[0] < IMG_SLOTS) {
          imgs[payload[0]].have = false;
          if (haveState && state.mode === MODE_INFO) { infoDirty = true; stateDirty = true; }
        }
        break;
      default: break;
    }
  }

  // =====================================================
  // SETUP / LOOP
  // =====================================================
  let syncWasAlive = false, lastSyncAt = 0;

  function reset() {
    th = THEMES[0];
    state = newGS(); drawnState = newGS(); configuredTimeSeconds = 120;
    haveState = false; screenDrawn = false; stateDirty = true; linkDrawn = false; lastLinkAlive = false; lastPlayedMode = 0;
    playerNames = ["", "", "", "", ""]; wifiSsid = "VA-Wurfspiel"; wifiPass = "wurfspiel1";
    HOLE_RGB = [rgb(0, 120, 255), rgb(200, 0, 255), rgb(255, 140, 0)];
    imgs.forEach(s => { s.have = false; s.name = ""; s.bits.fill(0); });
    infoDirty = false; hitActive = false; hitDirty = true; lastHitValid = false; gotConfig = false;
    syncWasAlive = false; lastSyncAt = 0;
  }
  function setup() {
    lcd.clearClipRect();
    lcd.fillScreen(th.bg);
    drawFullScreen();
  }
  function loop() {
    const now = millis();
    if (hitActive && now - hitStartedAt >= HIT_DISPLAY_MS) { hitActive = false; hitDirty = true; }
    if (stateDirty && haveState) updateScreen();
    const alive = Link.aliveDisp();
    if (!linkDrawn || alive !== lastLinkAlive) drawLinkIcon();
    if (alive && (!syncWasAlive || (!gotConfig && now - lastSyncAt > 2000))) {
      lastSyncAt = now;
      Link.sendToMain(MSG.CMD, Uint8Array.of(CMD.SYNC));
    }
    syncWasAlive = alive;
    if (hitDirty && haveState) refreshHit();
  }

  return {
    lcd, onMessage, setup, loop, reset,
    info: () => ({ layout: layoutIndex(), layoutName: th.layoutName, mode: state.mode, haveState, theme: th })
  };
})();

// ---- 05_main.js ----
// =====================================================================
//  MAIN-ESP (ESP32-C6), Version 5 - 1:1-Portierung der Spiellogik, Tasten, Sensoren, LEDs, Handy-Seite
// =====================================================================
const Main = (function () {
  // ---------- Konstanten ----------
  const PIN_UP = 7, PIN_DOWN = 0, PIN_OK = 3, PIN_RESET = 6;
  const PIN_UP2 = 10, PIN_DOWN2 = 8, PIN_OK2 = 11, PIN_RESET2 = 1;
  const PIN_10PTS = 15, PIN_20PTS = 23, PIN_30PTS = 22;
  const WEB_SSID = "VA-Wurfspiel", WEB_PASS = "wurfspiel1";

  const LED_COUNT_OUTER = 129, LED_COUNT_30 = 10, LED_COUNT_20 = 13, LED_COUNT_10 = 16;
  const LED_OFFSET_30 = 0, LED_OFFSET_20 = LED_OFFSET_30 + LED_COUNT_30, LED_OFFSET_10 = LED_OFFSET_20 + LED_COUNT_20;
  const LED_COUNT_HOLES = LED_COUNT_30 + LED_COUNT_20 + LED_COUNT_10;
  const LED_UPDATE_MS = 25;
  const HOLE_OFFSET = [LED_OFFSET_10, LED_OFFSET_20, LED_OFFSET_30];
  const HOLE_COUNT = [LED_COUNT_10, LED_COUNT_20, LED_COUNT_30];
  const DEFAULT_HOLE_COLOR = [[0, 120, 255], [200, 0, 255], [255, 140, 0]];
  const DEFAULT_OUTER_COLOR = [0, 150, 255];

  const BTN_DEBOUNCE_MS = 45, RETRIGGER_LOCK_MS = 130, SENSOR_LOCK_US = 20000;
  const REPEAT_DELAY_MS = 400, REPEAT_RATE_MS = 100;
  const SETTINGS_COMBO_MS = 1000;
  const PING_INTERVAL_MS = 1000, STATE_INTERVAL_MS = 350;
  const GAME_OVER_EFFECT_MS = 4000, MAX_PLAYERS = 5;
  const TA_SWEEP_START_MS = 2200, TA_SWEEP_END_MS = 700;
  const SETTING_COUNT = 10, LAYOUT_COUNT = 5, LINK_NAME_LEN = 8;
  const IMG_SLOTS = 4, IMG_BYTES = 3872, IMG_NAME_LEN = 16, IMG_CHUNK = 40;

  const MODE_MENU = 0, MODE_FREE = 1, MODE_CLASSIC_SETUP_PLAYERS = 2, MODE_CLASSIC_SETUP_TARGET = 3,
        MODE_CLASSIC_PLAYING = 4, MODE_TARGET_HUNT = 5, MODE_TIME_ATTACK = 6, MODE_GAME_OVER = 7,
        MODE_SETTINGS = 8, MODE_INFO = 9;
  const ACTION_UP = 0, ACTION_DOWN = 1, ACTION_OK = 2, ACTION_RESET = 3;
  const HOLE_POINTS = [10, 20, 30];
  const CLASSIC_TARGETS = [50, 100, 150, 200, 300, 500];
  const CLASSIC_TARGET_COUNT = CLASSIC_TARGETS.length;

  // Optionen des Simulators (nicht Teil der Firmware)
  const options = { fixAutoRepeat: false };

  // ---------- LED-Puffer ----------
  const ledsOuter = new Uint8Array(LED_COUNT_OUTER * 3);
  const ledsHoles = new Uint8Array(LED_COUNT_HOLES * 3);
  const shownOuter = new Uint8Array(LED_COUNT_OUTER * 3);     // so, wie sie nach FastLED.show() leuchten
  const shownHoles = new Uint8Array(LED_COUNT_HOLES * 3);
  let ledScale = 255, ledPowerMw = 0, ledPowerLimited = false, ledShowCount = 0;

  // ---------- Zustand ----------
  let cfg, playerNames, outerStyle, outerColor, HOLE_COLOR, cfgDirty;
  let settingsDirty, settingsDirtyAt;
  let recordCacheSec, recordCache, newRecord;
  let gameMode, menuSelection, setupPlayerCount, setupTargetIndex, activePlayer;
  let freeScore, timeAttackScore, playerScore, targetHole, targetHits, targetScore;
  let timeAttackStartedAt, gameOverAt, winnerPlayer, settingSelection, settingEditing, infoPage;
  let holeHitAt, holeHitValid, holeHitCorrect, lastHitAt, lastHitValid, lastHitCorrect, lastHitHole;
  let lastActivityAt, taPos, taDir, taLastMs, ledForceUpdate, lastLedUpdateAt;
  let boardLedOn, boardLedOffAt;
  let inputs, pinState, pending, comboTiming, comboLatched, comboAt, comboSource, repeatAt, repeatActive;
  let sensorFlag, sensorLastUs, holeAcceptedAt;
  let fsReady, imgValidMask, imgSendMask, imgDelMask, imgCur, imgPhase, imgOff, imgSeq, imgWait, imgTries, imgSentAt, imgPauseUntil, imgBuf, imgNameBuf;
  let cfgLastAt, cfgAgainAt, cfgWasAlive;
  let lastPingAt, lastStateAt;
  let booted = false;

  const uartLink = {
    send(type, payload, n, ack) { return Link.sendToDisp(type, payload ? payload.subarray(0, n) : [], ack); },
    lastSeq() { return Link.lastSeq(); },
    acked(seq) { return Link.acked(seq); },
    alive() { return Link.aliveMain(); }
  };
  const log = (t) => Hooks.log(t);

  // =====================================================
  // Hilfsfunktionen
  // =====================================================
  const clampInt = (v, lo, hi) => constrain(v | 0, lo, hi);
  const packRgb = c => (c[0] << 16) | (c[1] << 8) | c[2];
  const unpackRgb = v => [(v >> 16) & 255, (v >> 8) & 255, v & 255];

  function sanitizeText(input, maxLen) {
    const MAP = { "ä": "ae", "ö": "oe", "ü": "ue", "Ä": "Ae", "Ö": "Oe", "Ü": "Ue", "ß": "ss" };
    let out = "";
    for (const ch of String(input || "")) {
      if (out.length >= maxLen) break;
      if (MAP[ch]) { for (const r of MAP[ch]) { if (out.length < maxLen) out += r; } continue; }
      const c = ch.charCodeAt(0);
      if (c >= 0x80) continue;
      const alnum = (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
      if (alnum || ch === " " || ch === "." || ch === "-" || ch === "_") {
        if (ch === " " && out.length === 0) continue;
        out += ch;
      }
    }
    return out.replace(/ +$/, "");
  }

  // =====================================================
  // "NVS" (Preferences) und "LittleFS"
  // =====================================================
  function loadSettings() {
    cfg = { outerBright: 25, holeBright: 35, outerOn: true, holesOn: true, effects: true, hitFlashMs: 1000, cooldownMs: 500, timeSec: 120, standbySec: 30, layout: 0 };
    cfg.outerBright = clampInt(Store.get("ob", cfg.outerBright), 0, 100);
    cfg.holeBright = clampInt(Store.get("hb", cfg.holeBright), 0, 100);
    cfg.outerOn = !!Store.get("oo", cfg.outerOn);
    cfg.holesOn = !!Store.get("ho", cfg.holesOn);
    cfg.effects = !!Store.get("fx", cfg.effects);
    cfg.hitFlashMs = clampInt(Store.get("hf", cfg.hitFlashMs), 100, 3000);
    cfg.cooldownMs = clampInt(Store.get("cd", cfg.cooldownMs), 0, 2000);
    cfg.timeSec = clampInt(Store.get("ta", cfg.timeSec), 10, 240);
    cfg.standbySec = clampInt(Store.get("sb", cfg.standbySec), 0, 300);
    cfg.layout = clampInt(Store.get("ly", cfg.layout), 0, LAYOUT_COUNT - 1);
    playerNames = [];
    for (let i = 0; i < MAX_PLAYERS; i++) playerNames.push(sanitizeText(Store.get("n" + i, ""), LINK_NAME_LEN));
    HOLE_COLOR = DEFAULT_HOLE_COLOR.map(c => c.slice());
    for (let h = 0; h < 3; h++) HOLE_COLOR[h] = unpackRgb(Store.get("c" + h, packRgb(HOLE_COLOR[h])) >>> 0);
    outerStyle = clampInt(Store.get("os", 0), 0, 2);
    outerColor = unpackRgb(Store.get("oc", packRgb(DEFAULT_OUTER_COLOR)) >>> 0);
  }
  function saveSettingsNow() {
    Store.set("ob", cfg.outerBright); Store.set("hb", cfg.holeBright);
    Store.set("oo", cfg.outerOn); Store.set("ho", cfg.holesOn); Store.set("fx", cfg.effects);
    Store.set("hf", cfg.hitFlashMs); Store.set("cd", cfg.cooldownMs); Store.set("ta", cfg.timeSec);
    Store.set("sb", cfg.standbySec); Store.set("ly", cfg.layout);
    for (let i = 0; i < MAX_PLAYERS; i++) Store.set("n" + i, playerNames[i]);
    for (let h = 0; h < 3; h++) Store.set("c" + h, packRgb(HOLE_COLOR[h]));
    Store.set("os", outerStyle); Store.set("oc", packRgb(outerColor));
    settingsDirty = false;
    log("Einstellungen gespeichert");
  }
  function markSettingsDirty() { settingsDirty = true; settingsDirtyAt = millis(); }
  function settingsTask() { if (settingsDirty && millis() - settingsDirtyAt >= 2000) saveSettingsNow(); }

  // Rekord pro Zeitdruck-Dauer
  function currentRecord() {
    if (recordCacheSec !== cfg.timeSec) { recordCache = Store.get("r" + cfg.timeSec, 0) | 0; recordCacheSec = cfg.timeSec; }
    return recordCache;
  }
  function storeRecord(score) { Store.set("r" + cfg.timeSec, score); recordCache = score; recordCacheSec = cfg.timeSec; }
  function clearRecords() {
    for (let s = 10; s <= 240; s += 10) Store.remove("r" + s);
    recordCacheSec = 0; recordCache = 0; newRecord = false;
  }

  // LittleFS: Pfad -> Uint8Array (Bild) bzw. String (Name), dauerhaft ueber localStorage
  const FS = {
    files: {},
    load() {
      this.files = {};
      const raw = Store.get("fs", {});
      for (const k of Object.keys(raw)) {
        if (k.endsWith(".bin")) { try { this.files[k] = Uint8Array.from(atob(raw[k]), c => c.charCodeAt(0)); } catch (e) {} }
        else this.files[k] = raw[k];
      }
    },
    persist() {
      const raw = {};
      for (const k of Object.keys(this.files)) {
        const v = this.files[k];
        if (v instanceof Uint8Array) { let s = ""; for (let i = 0; i < v.length; i++) s += String.fromCharCode(v[i]); raw[k] = btoa(s); }
        else raw[k] = v;
      }
      Store.set("fs", raw);
    },
    clear() { this.files = {}; Store.remove("fs"); }
  };

  // =====================================================
  // Board-LED
  // =====================================================
  function boardLedFlash(r, g, b, durationMs) {
    Hooks.boardLed(r, g, b);
    boardLedOn = true;
    boardLedOffAt = millis() + (durationMs === undefined ? 100 : durationMs);
  }
  function boardLedTask() {
    if (boardLedOn && millis() - boardLedOffAt >= 0) { Hooks.boardLed(0, 0, 0); boardLedOn = false; }
  }

  // =====================================================
  // Modus-Wechsel, Einstellungen
  // =====================================================
  function isStandby(now) {
    if (cfg.standbySec === 0) return false;
    if (gameMode !== MODE_MENU && gameMode !== MODE_GAME_OVER) return false;
    return now - lastActivityAt >= cfg.standbySec * 1000;
  }
  function clearHits() { for (let i = 0; i < 3; i++) holeHitValid[i] = false; lastHitValid = false; }

  function enterSettings() {
    gameMode = MODE_SETTINGS; settingSelection = 0; settingEditing = false; winnerPlayer = 255;
    clearHits(); log("Einstellungen geoeffnet"); sendGameState();
  }
  function enterInfo() { gameMode = MODE_INFO; infoPage = 0; clearHits(); sendGameState(); }
  function toggleInfo() { if (gameMode === MODE_MENU) enterInfo(); else if (gameMode === MODE_INFO) goToMenu(); }
  const stepVal = (v, d, step, lo, hi) => constrain(v + d * step, lo, hi);

  function settingsMove(direction) {
    if (!settingEditing) {
      settingSelection = (settingSelection + SETTING_COUNT + direction) % SETTING_COUNT;
      sendGameState();
      return;
    }
    const d = -direction;
    switch (settingSelection) {
      case 0: cfg.outerBright = stepVal(cfg.outerBright, d, 5, 0, 100); break;
      case 1: cfg.holeBright = stepVal(cfg.holeBright, d, 5, 0, 100); break;
      case 2: cfg.outerOn = !cfg.outerOn; break;
      case 3: cfg.holesOn = !cfg.holesOn; break;
      case 4: cfg.effects = !cfg.effects; break;
      case 5: cfg.hitFlashMs = stepVal(cfg.hitFlashMs, d, 100, 100, 3000); break;
      case 6: cfg.cooldownMs = stepVal(cfg.cooldownMs, d, 100, 0, 2000); break;
      case 7: cfg.timeSec = stepVal(cfg.timeSec, d, 10, 10, 240); break;
      case 8: cfg.standbySec = stepVal(cfg.standbySec, d, 10, 0, 300); break;
      case 9: cfg.layout = (cfg.layout + LAYOUT_COUNT + d) % LAYOUT_COUNT; break;
    }
    markSettingsDirty();
    ledForceUpdate = true;
    sendGameState();
  }

  // =====================================================
  // UART: Spielzustand
  // =====================================================
  const putU16 = (a, o, v) => { a[o] = v & 255; a[o + 1] = (v >> 8) & 255; };
  const currentClassicTarget = () => CLASSIC_TARGETS[setupTargetIndex];
  const winnerScore = () => {
    if (winnerPlayer < MAX_PLAYERS) return playerScore[winnerPlayer];
    if (winnerPlayer === 250) return timeAttackScore;
    if (winnerPlayer === 251) return targetScore;
    return freeScore;
  };
  const secondsLeftNow = () => {
    const el = Math.floor((millis() - timeAttackStartedAt) / 1000);
    return el < cfg.timeSec ? cfg.timeSec - el : 0;
  };

  function sendGameState() {
    const payload = new Uint8Array(LINK_STATE_LEN);
    putU16(payload, 12, currentRecord());
    payload[14] = newRecord ? 1 : 0;

    if (gameMode === MODE_SETTINGS) {
      payload[0] = MODE_SETTINGS; payload[1] = settingSelection; payload[2] = 1; payload[3] = 0;
      payload[4] = cfg.outerBright; payload[5] = cfg.holeBright;
      payload[6] = (cfg.outerOn ? 1 : 0) | (cfg.holesOn ? 2 : 0) | (cfg.effects ? 4 : 0) | (settingEditing ? 8 : 0);
      payload[7] = cfg.layout;
      payload[8] = Math.floor(cfg.hitFlashMs / 100);
      payload[9] = cfg.timeSec;
      payload[10] = Math.floor(cfg.cooldownMs / 100);
      payload[11] = Math.floor(cfg.standbySec / 10);
      uartLink.send(MSG.GAME_STATE, payload, payload.length, true);
      return;
    }

    let currentScore = 0, goalScore = 0, secondsLeft = 0;
    switch (gameMode) {
      case MODE_FREE: currentScore = freeScore; break;
      case MODE_CLASSIC_SETUP_PLAYERS: case MODE_CLASSIC_SETUP_TARGET: goalScore = currentClassicTarget(); break;
      case MODE_CLASSIC_PLAYING: currentScore = playerScore[activePlayer]; goalScore = currentClassicTarget(); break;
      case MODE_TARGET_HUNT: currentScore = targetScore; break;
      case MODE_TIME_ATTACK: currentScore = timeAttackScore; secondsLeft = secondsLeftNow(); break;
      case MODE_GAME_OVER: currentScore = winnerScore(); break;
      default: break;
    }
    payload[0] = gameMode;
    payload[1] = (gameMode === MODE_INFO) ? infoPage : menuSelection;
    payload[2] = setupPlayerCount;
    payload[3] = activePlayer;
    putU16(payload, 4, currentScore);
    putU16(payload, 6, goalScore);
    payload[8] = (targetHole & 0x0F) | ((cfg.layout & 0x0F) << 4);
    payload[9] = secondsLeft;
    payload[10] = Math.min(targetHits, 255);
    payload[11] = (gameMode === MODE_GAME_OVER) ? winnerPlayer : cfg.timeSec;
    uartLink.send(MSG.GAME_STATE, payload, payload.length, true);
  }
  function sendScoreEvent(hole, points, correct) {
    const p = new Uint8Array(4); p[0] = hole; putU16(p, 1, points); p[3] = correct ? 1 : 0;
    uartLink.send(MSG.SCORE_EVENT, p, 4, true);
  }
  function sendGameOver(winner, finalScore) {
    const p = new Uint8Array(3); p[0] = winner; putU16(p, 1, finalScore);
    uartLink.send(MSG.GAME_OVER, p, 3, true);
  }
  function sendNames() {
    const p = new Uint8Array(MAX_PLAYERS * LINK_NAME_LEN);
    for (let i = 0; i < MAX_PLAYERS; i++) for (let k = 0; k < playerNames[i].length && k < LINK_NAME_LEN; k++) p[i * LINK_NAME_LEN + k] = playerNames[i].charCodeAt(k);
    uartLink.send(MSG.NAMES, p, p.length, false);
  }
  function sendColors() {
    const p = new Uint8Array(9);
    for (let h = 0; h < 3; h++) { p[h * 3] = HOLE_COLOR[h][0]; p[h * 3 + 1] = HOLE_COLOR[h][1]; p[h * 3 + 2] = HOLE_COLOR[h][2]; }
    uartLink.send(MSG.COLORS, p, 9, false);
  }
  function sendWifi() {
    const a = WEB_SSID.length, b = WEB_PASS.length;
    const p = new Uint8Array(a + b + 2);
    for (let i = 0; i < a; i++) p[i] = WEB_SSID.charCodeAt(i);
    for (let i = 0; i < b; i++) p[a + 1 + i] = WEB_PASS.charCodeAt(i);
    uartLink.send(MSG.WIFI, p, p.length, false);
  }
  function sendConfig() { sendNames(); sendColors(); sendWifi(); }

  // =====================================================
  // LED-EFFEKTE
  // =====================================================
  const pct255 = p => Math.floor((p * 255 + 50) / 100);

  function flashHole(hole, correct) {
    const now = millis();
    holeHitAt[hole] = now; holeHitValid[hole] = true; holeHitCorrect[hole] = correct;
    lastHitAt = now; lastHitValid = true; lastHitCorrect = correct; lastHitHole = hole;
    ledForceUpdate = true;
  }

  function ringBreathe(h, c, lo, hi, bpm, phase) {
    const b = beatsin8(bpm, lo, hi, 0, phase & 255);
    fillSolid(ledsHoles, HOLE_OFFSET[h], HOLE_COUNT[h], nscale8videoColor(c, b));
  }
  function ringComet(h, c, now, periodMs, reverse, tail) {
    const n = HOLE_COUNT[h], off = HOLE_OFFSET[h];
    const head = Math.floor(((now % periodMs) * n) / periodMs) & 255;
    for (let t = 0; t < tail; t++) {
      const idx = reverse ? (head + t) % n : (head + n - t) % n;
      nblendPix(ledsHoles, off + idx, c, 255 - idiv(t * 230, tail));
    }
  }
  function ringHit(h, now) {
    if (!holeHitValid[h]) return;
    const t = now - holeHitAt[h];
    if (t >= cfg.hitFlashMs) { holeHitValid[h] = false; return; }
    const k = 255 - (Math.floor((t * 255) / cfg.hitFlashMs) & 255);
    const n = HOLE_COUNT[h], off = HOLE_OFFSET[h];
    if (holeHitCorrect[h]) {
      const c = (t < 120) ? [255, 255, 255] : [0, 255, 60];
      for (let i = 0; i < n; i++) nblendPix(ledsHoles, off + i, c, k);
      if (t < Math.floor(cfg.hitFlashMs * 6 / 10)) {
        ringComet(h, [255, 255, 255], now, 350, false, 6);
        ringComet(h, [255, 255, 255], now + 175, 350, false, 6);
      }
    } else {
      if (Math.floor(t / 90) % 2 === 0) fillSolid(ledsHoles, off, n, [255, 50, 0]);
      else fillSolid(ledsHoles, off, n, [60, 0, 0]);
    }
  }

  function renderHoles(now, standby) {
    if (!cfg.effects) {
      for (let h = 0; h < 3; h++) {
        let c = [255, 0, 0];
        if (gameMode === MODE_TARGET_HUNT) c = (h === targetHole) ? [0, 255, 0] : [70, 0, 0];
        else if (gameMode === MODE_GAME_OVER) c = [255, 140, 0];
        fillSolid(ledsHoles, HOLE_OFFSET[h], HOLE_COUNT[h], c);
      }
      return;
    }
    if (standby) {
      const hue = Math.floor(now / 28) & 255;
      for (let k = 0; k < LED_COUNT_HOLES; k++) setPix(ledsHoles, k, hsv((hue + Math.floor((k * 255) / LED_COUNT_HOLES)) & 255, 200, 255));
      return;
    }
    switch (gameMode) {
      case MODE_TARGET_HUNT:
        for (let h = 0; h < 3; h++) {
          if (h === targetHole) {
            ringBreathe(h, [0, 255, 40], 110, 255, 70, 0);
            ringComet(h, [255, 255, 255], now, 500, false, 5);
            ringComet(h, [255, 255, 255], now + 250, 500, false, 5);
          } else {
            ringBreathe(h, [150, 0, 0], 10, 45, 20, h * 40);
          }
        }
        break;
      case MODE_GAME_OVER:
        if (now - gameOverAt < GAME_OVER_EFFECT_MS) {
          for (let h = 0; h < 3; h++) {
            const n = HOLE_COUNT[h];
            for (let i = 0; i < n; i++)
              setPix(ledsHoles, HOLE_OFFSET[h] + i, hsv((Math.floor(now / 5) + idiv(i * 255, n) + h * 85) & 255, 255, 255));
          }
        } else {
          for (let h = 0; h < 3; h++) ringBreathe(h, [255, 160, 0], 60, 255, 20, h * 40);
        }
        break;
      case MODE_TIME_ATTACK: {
        const total = cfg.timeSec * 1000;
        let elapsed = now - timeAttackStartedAt;
        if (elapsed > total) elapsed = total;
        const progress = Math.floor((elapsed * 100) / total) & 255;
        const bpm = 40 + progress;
        const period = 1200 - progress * 6;
        for (let h = 0; h < 3; h++) {
          ringBreathe(h, HOLE_COLOR[h], 60, 255, bpm, h * 50);
          ringComet(h, [255, 255, 255], now, period, (h & 1) === 1, 4);
        }
        break;
      }
      default:
        for (let h = 0; h < 3; h++) {
          ringBreathe(h, HOLE_COLOR[h], 70, 255, 25, h * 40);
          ringComet(h, [255, 255, 255], now, 1800 + h * 300, (h & 1) === 1, 4);
        }
        break;
    }
    for (let h = 0; h < 3; h++) ringHit(h, now);
  }

  function drawOuterAmbient(now) {
    if (outerStyle === 1) { fillSolid(ledsOuter, 0, LED_COUNT_OUTER, outerColor); return; }
    if (outerStyle === 2) { fillSolid(ledsOuter, 0, LED_COUNT_OUTER, nscale8videoColor(outerColor, beatsin8(20, 40, 255))); return; }
    const hue = Math.floor(now / 28) & 255;
    for (let i = 0; i < LED_COUNT_OUTER; i++) setPix(ledsOuter, i, hsv((hue + Math.floor((i * 255) / LED_COUNT_OUTER)) & 255, 200, 255));
  }
  function drawOuterTimeAttack(now) {
    const total = cfg.timeSec * 1000;
    let elapsed = now - timeAttackStartedAt;
    if (elapsed > total) elapsed = total;
    const progress = elapsed / total;
    const sweepMs = TA_SWEEP_START_MS - (TA_SWEEP_START_MS - TA_SWEEP_END_MS) * progress;
    let dt = now - taLastMs;
    taLastMs = now;
    if (dt > 100) dt = 100;
    taPos += taDir * (dt / sweepMs);
    if (taPos >= 1.0) { taPos = 2.0 - taPos; taDir = -1; }
    else if (taPos <= 0.0) { taPos = -taPos; taDir = 1; }

    const lastSeconds = (total - elapsed) < 10000;
    const bg = lastSeconds ? beatsin8(120, 4, 30) : 6;
    fillSolid(ledsOuter, 0, LED_COUNT_OUTER, [bg, 0, 0]);
    const p = (1.0 - taPos) * (LED_COUNT_OUTER - 1);
    const i0 = constrain(Math.trunc(p), 0, LED_COUNT_OUTER - 1);
    const f = p - i0;
    setPix(ledsOuter, i0, [Math.trunc(255 * (1.0 - f)) & 255, 0, 0]);
    if (i0 + 1 < LED_COUNT_OUTER) setPix(ledsOuter, i0 + 1, [Math.trunc(255 * f) & 255, 0, 0]);
  }
  function drawOuterGameOver(now) {
    const hue = Math.floor(now / 3) & 255;
    for (let i = 0; i < LED_COUNT_OUTER; i++) setPix(ledsOuter, i, hsv((hue + ((i * 6) & 255)) & 255, 255, 255));
  }
  function renderOuter(now) {
    if (!cfg.effects) { fillSolid(ledsOuter, 0, LED_COUNT_OUTER, [0, 150, 255]); return; }
    if (gameMode === MODE_TIME_ATTACK) drawOuterTimeAttack(now);
    else if (gameMode === MODE_GAME_OVER && now - gameOverAt < GAME_OVER_EFFECT_MS) drawOuterGameOver(now);
    else drawOuterAmbient(now);

    if (lastHitValid) {
      const t = now - lastHitAt, D = 450;
      if (t < D) {
        const amt = Math.floor(((D - t) * 150) / D) & 255;
        const c = lastHitCorrect ? HOLE_COLOR[lastHitHole] : [255, 0, 0];
        for (let i = 0; i < LED_COUNT_OUTER; i++) nblendPix(ledsOuter, i, c, amt);
      } else {
        lastHitValid = false;
      }
    }
  }

  // FastLED.show(): Leistungsbegrenzung auf 5 V / 3000 mA, dann Ausgabe an die "LEDs"
  function fastLedShow() {
    const total = unscaledPower_mW(ledsOuter, LED_COUNT_OUTER) + unscaledPower_mW(ledsHoles, LED_COUNT_HOLES);
    const maxMw = 5 * 3000;
    let scale = 255;
    const requested = Math.floor((total * scale) / 256);
    ledPowerLimited = false;
    if (requested > maxMw) { scale = Math.floor((scale * maxMw) / requested); ledPowerLimited = true; }
    ledScale = scale;
    ledPowerMw = Math.floor((total * scale) / 256);
    const conv = (src, dst) => {
      if (scale === 255) dst.set(src);
      else for (let i = 0; i < src.length; i++) dst[i] = (src[i] * (1 + scale)) >> 8;
    };
    conv(ledsOuter, shownOuter); conv(ledsHoles, shownHoles);
    ledShowCount++;
  }

  function ledTask() {
    const now = millis();
    if (!ledForceUpdate && now - lastLedUpdateAt < LED_UPDATE_MS) return;
    ledForceUpdate = false;
    lastLedUpdateAt = now;
    const standby = isStandby(now);
    renderOuter(now);
    renderHoles(now, standby);
    if (!cfg.outerOn) ledsOuter.fill(0); else nscale8videoArray(ledsOuter, LED_COUNT_OUTER, pct255(cfg.outerBright));
    if (!cfg.holesOn) ledsHoles.fill(0); else nscale8videoArray(ledsHoles, LED_COUNT_HOLES, pct255(cfg.holeBright));
    fastLedShow();
  }

  // =====================================================
  // SPIELLOGIK
  // =====================================================
  function goToMenu() {
    gameMode = MODE_MENU; newRecord = false; menuSelection = 0; activePlayer = 0; winnerPlayer = 255;
    lastActivityAt = millis();
    sendGameState();
  }
  function startFreeGame() { freeScore = 0; winnerPlayer = 255; gameMode = MODE_FREE; log("Freies Spiel gestartet"); sendGameState(); }
  function startClassicSetup() {
    setupPlayerCount = 1; setupTargetIndex = 1; activePlayer = 0; winnerPlayer = 255;
    playerScore.fill(0); gameMode = MODE_CLASSIC_SETUP_PLAYERS; sendGameState();
  }
  function startClassicGame() {
    playerScore.fill(0); activePlayer = 0; winnerPlayer = 255; gameMode = MODE_CLASSIC_PLAYING;
    log("Classic gestartet: " + setupPlayerCount + " Spieler, Ziel " + currentClassicTarget());
    sendGameState();
  }
  function chooseNextTarget(oldTarget) {
    let nt;
    do { nt = randomInt(0, 3); } while (nt === oldTarget);
    return nt;
  }
  function startTargetHunt() {
    targetScore = 0; targetHits = 0; winnerPlayer = 255; targetHole = randomInt(0, 3);
    gameMode = MODE_TARGET_HUNT; log("Zieljagd gestartet"); sendGameState();
  }
  function startTimeAttack() {
    timeAttackScore = 0; winnerPlayer = 255; timeAttackStartedAt = millis();
    taPos = 0.0; taDir = 1; taLastMs = millis();
    gameMode = MODE_TIME_ATTACK; log("Zeitdruck gestartet (" + cfg.timeSec + " s)"); sendGameState();
  }
  function endGame(winner, finalScore) {
    winnerPlayer = winner; gameOverAt = millis(); lastActivityAt = gameOverAt; gameMode = MODE_GAME_OVER;
    newRecord = false;
    if (winner === 250 && finalScore > currentRecord()) { storeRecord(finalScore); newRecord = true; }
    log("Spielende (" + finalScore + " Punkte)" + (newRecord ? " - neuer Rekord" : ""));
    sendGameOver(winner, finalScore);
    sendGameState();
    boardLedFlash(0, 180, 0, 400);
  }
  function nextPlayer() {
    if (gameMode !== MODE_CLASSIC_PLAYING) return;
    activePlayer = (activePlayer + 1) % setupPlayerCount;
    boardLedFlash(0, 0, 180, 80);
    sendGameState();
  }

  function onHoleHit(hole) {
    const points = HOLE_POINTS[hole];
    switch (gameMode) {
      case MODE_FREE:
        freeScore += points; flashHole(hole, true); boardLedFlash(0, 160, 0, 80);
        sendScoreEvent(hole, points, true); sendGameState();
        Hooks.hit(hole, points, true);
        break;
      case MODE_CLASSIC_PLAYING:
        playerScore[activePlayer] += points; flashHole(hole, true); boardLedFlash(0, 160, 0, 80);
        sendScoreEvent(hole, points, true);
        Hooks.hit(hole, points, true);
        if (playerScore[activePlayer] >= currentClassicTarget()) endGame(activePlayer, playerScore[activePlayer]);
        else sendGameState();
        break;
      case MODE_TARGET_HUNT:
        if (hole === targetHole) {
          targetHits++; targetScore += points; flashHole(hole, true); boardLedFlash(0, 180, 0, 100);
          sendScoreEvent(hole, points, true);
          Hooks.hit(hole, points, true);
          targetHole = chooseNextTarget(targetHole);
        } else {
          flashHole(hole, false); boardLedFlash(180, 50, 0, 100);
          sendScoreEvent(hole, 0, false);
          Hooks.hit(hole, 0, false);
        }
        sendGameState();
        break;
      case MODE_TIME_ATTACK:
        timeAttackScore += points; flashHole(hole, true); boardLedFlash(0, 160, 0, 80);
        sendScoreEvent(hole, points, true); sendGameState();
        Hooks.hit(hole, points, true);
        break;
      default:
        Hooks.hit(hole, 0, null);     // Treffer ausserhalb eines Spiels: zaehlt nichts
        break;
    }
  }

  // =====================================================
  // BILDER VOM HANDY (LittleFS) + UEBERTRAGUNG ANS DISPLAY
  // =====================================================
  const imgPath = (slot, name) => (name ? "/img" + slot + ".nm" : "/img" + slot + ".bin");
  function imgScan() {
    imgValidMask = 0;
    if (!fsReady) return;
    for (let s = 0; s < IMG_SLOTS; s++) {
      const f = FS.files[imgPath(s, false)];
      if (f && f.length === IMG_BYTES) imgValidMask |= (1 << s);
    }
  }
  const imgValid = slot => slot >= 0 && slot < IMG_SLOTS && (imgValidMask & (1 << slot)) !== 0;
  function imgName(slot) {
    if (!imgValid(slot)) return "";
    const n = FS.files[imgPath(slot, true)];
    return typeof n === "string" ? n.slice(0, IMG_NAME_LEN) : "";
  }
  function imgSave(slot, data, name) {
    if (!fsReady || slot >= IMG_SLOTS) return false;
    FS.files[imgPath(slot, false)] = Uint8Array.from(data);
    FS.files[imgPath(slot, true)] = name;
    FS.persist();
    imgValidMask |= (1 << slot);
    if (imgCur === slot) imgCur = -1;
    return true;
  }
  function imgDelete(slot) {
    if (!fsReady || slot >= IMG_SLOTS) return;
    delete FS.files[imgPath(slot, false)]; delete FS.files[imgPath(slot, true)];
    FS.persist();
    imgValidMask &= ~(1 << slot);
    if (imgCur === slot) imgCur = -1;
  }
  const infoPageCount = () => { let n = 2; for (let s = 0; s < IMG_SLOTS; s++) if (imgValid(s)) n++; return n; };

  function requestSync() { cfgDirty = true; imgSendMask = imgValidMask; imgDelMask = 0; imgCur = -1; imgPauseUntil = 0; }

  function imgSendFrame() {
    const p = new Uint8Array(48);
    let n = 0, type = MSG.IMG_END;
    switch (imgPhase) {
      case 0:
        type = MSG.IMG_BEGIN; p[0] = imgCur;
        for (let k = 0; k < imgNameBuf.length && k < IMG_NAME_LEN; k++) p[1 + k] = imgNameBuf.charCodeAt(k);
        n = 1 + IMG_NAME_LEN;
        break;
      case 1: {
        type = MSG.IMG_DATA;
        const len = Math.min(IMG_CHUNK, IMG_BYTES - imgOff);
        p[0] = imgCur; p[1] = imgOff & 255; p[2] = imgOff >> 8;
        p.set(imgBuf.subarray(imgOff, imgOff + len), 3);
        n = 3 + len;
        break;
      }
      case 2: type = MSG.IMG_END; p[0] = imgCur; n = 1; break;
      default: type = MSG.IMG_DEL; p[0] = imgCur; n = 1; break;
    }
    uartLink.send(type, p, n, true);
    imgSeq = uartLink.lastSeq();
    imgWait = true;
    imgSentAt = millis();
  }
  function imgLoad(slot) {
    const f = FS.files[imgPath(slot, false)];
    if (!f || f.length !== IMG_BYTES) return false;
    imgBuf.set(f);
    imgNameBuf = imgName(slot);
    return true;
  }
  function imgTask() {
    if (!uartLink.alive()) { imgWait = false; return; }
    const now = millis();
    if (imgCur < 0) {
      imgWait = false;
      if (imgDelMask) {
        for (let s = 0; s < IMG_SLOTS; s++) if (imgDelMask & (1 << s)) { imgCur = s; break; }
        imgPhase = 3; imgTries = 0;
      } else if (imgSendMask && now - imgPauseUntil >= 0) {
        for (let s = 0; s < IMG_SLOTS; s++) if (imgSendMask & (1 << s)) { imgCur = s; break; }
        if (!imgValid(imgCur) || !imgLoad(imgCur)) { imgSendMask &= ~(1 << imgCur); imgCur = -1; return; }
        imgPhase = 0; imgOff = 0; imgTries = 0;
      }
      if (imgCur < 0) return;
    }
    if (!imgWait) { imgSendFrame(); return; }
    if (uartLink.acked(imgSeq)) {
      imgWait = false; imgTries = 0;
      switch (imgPhase) {
        case 0: imgPhase = 1; imgOff = 0; break;
        case 1:
          imgOff += Math.min(IMG_CHUNK, IMG_BYTES - imgOff);
          if (imgOff >= IMG_BYTES) imgPhase = 2;
          break;
        case 2: imgSendMask &= ~(1 << imgCur); imgCur = -1; break;
        default: imgDelMask &= ~(1 << imgCur); imgCur = -1; break;
      }
      return;
    }
    if (now - imgSentAt > 150) {
      if (++imgTries > 15) { imgCur = -1; imgWait = false; imgPauseUntil = now + 3000; return; }
      imgSendFrame();
    }
  }
  function configTask() {
    const alive = uartLink.alive();
    const now = millis();
    if (alive && !cfgWasAlive) requestSync();
    cfgWasAlive = alive;
    if (!alive) return;
    if (cfgDirty) { cfgDirty = false; cfgLastAt = now; cfgAgainAt = now + 300; sendConfig(); }
    else if (cfgAgainAt && now - cfgAgainAt >= 0) { cfgAgainAt = 0; sendConfig(); }
    else if (now - cfgLastAt > 10000) { cfgLastAt = now; sendConfig(); }
  }

  // =====================================================
  // TASTER-STEUERUNG
  // =====================================================
  const menuReversed = () => cfg.layout >= 3;
  function menuStep(next) {
    if (menuReversed()) next = !next;
    menuSelection = next ? (menuSelection + 1) % 4 : (menuSelection + 3) % 4;
  }
  function handleUp() {
    if (gameMode === MODE_SETTINGS) { settingsMove(-1); return; }
    switch (gameMode) {
      case MODE_MENU: menuStep(false); sendGameState(); break;
      case MODE_INFO: infoPage = (infoPage + 1) % infoPageCount(); sendGameState(); break;
      case MODE_CLASSIC_SETUP_PLAYERS: if (setupPlayerCount < MAX_PLAYERS) setupPlayerCount++; sendGameState(); break;
      case MODE_CLASSIC_SETUP_TARGET: setupTargetIndex = (setupTargetIndex + 1) % CLASSIC_TARGET_COUNT; sendGameState(); break;
      case MODE_CLASSIC_PLAYING: nextPlayer(); break;
      default: break;
    }
  }
  function handleDown() {
    if (gameMode === MODE_SETTINGS) { settingsMove(1); return; }
    switch (gameMode) {
      case MODE_MENU: menuStep(true); sendGameState(); break;
      case MODE_INFO: infoPage = (infoPage + infoPageCount() - 1) % infoPageCount(); sendGameState(); break;
      case MODE_CLASSIC_SETUP_PLAYERS: if (setupPlayerCount > 1) setupPlayerCount--; sendGameState(); break;
      case MODE_CLASSIC_SETUP_TARGET: setupTargetIndex = (setupTargetIndex + CLASSIC_TARGET_COUNT - 1) % CLASSIC_TARGET_COUNT; sendGameState(); break;
      default: break;
    }
  }
  function handleOk() {
    if (gameMode === MODE_SETTINGS) { settingEditing = !settingEditing; sendGameState(); return; }
    switch (gameMode) {
      case MODE_MENU:
        if (menuSelection === 0) startFreeGame();
        else if (menuSelection === 1) startClassicSetup();
        else if (menuSelection === 2) startTargetHunt();
        else if (menuSelection === 3) startTimeAttack();
        break;
      case MODE_CLASSIC_SETUP_PLAYERS: gameMode = MODE_CLASSIC_SETUP_TARGET; sendGameState(); break;
      case MODE_CLASSIC_SETUP_TARGET: startClassicGame(); break;
      case MODE_GAME_OVER: goToMenu(); break;
      case MODE_INFO: infoPage = (infoPage + 1) % infoPageCount(); sendGameState(); break;
      default: break;
    }
  }
  function handleReset() {
    if (gameMode === MODE_SETTINGS) { saveSettingsNow(); goToMenu(); return; }
    switch (gameMode) {
      case MODE_MENU: enterInfo(); break;
      case MODE_INFO: goToMenu(); break;
      case MODE_FREE: if (freeScore === 0) goToMenu(); else { freeScore = 0; sendGameState(); } break;
      case MODE_CLASSIC_SETUP_PLAYERS: goToMenu(); break;
      case MODE_CLASSIC_SETUP_TARGET: gameMode = MODE_CLASSIC_SETUP_PLAYERS; sendGameState(); break;
      default: goToMenu(); break;
    }
  }
  function handleAction(action) {
    const now = millis();
    const wasStandby = isStandby(now);
    lastActivityAt = now;
    ledForceUpdate = true;
    if (wasStandby) return;
    switch (action) {
      case ACTION_UP: handleUp(); break;
      case ACTION_DOWN: handleDown(); break;
      case ACTION_OK: handleOk(); break;
      case ACTION_RESET: handleReset(); break;
    }
  }

  // =====================================================
  // SENSOREN (Interrupt) UND TASTER (entprellt)
  // =====================================================
  const micros = () => millis() * 1000;
  function sensorISR(idx) {
    const t = micros();
    if (t - sensorLastUs[idx] >= SENSOR_LOCK_US) { sensorLastUs[idx] = t; sensorFlag[idx] = true; }
  }
  function sensorTask() {
    for (let i = 0; i < 3; i++) {
      if (!sensorFlag[i]) continue;
      sensorFlag[i] = false;
      const now = millis();
      lastActivityAt = now;
      if (cfg.cooldownMs > 0 && now - holeAcceptedAt[i] < cfg.cooldownMs) { Hooks.blocked(i); continue; }
      holeAcceptedAt[i] = now;
      onHoleHit(i);
    }
  }

  const digitalRead = pin => (pinState[pin] ? 1 : 0);
  function setupInputs() {
    const def = [[PIN_UP, ACTION_UP], [PIN_DOWN, ACTION_DOWN], [PIN_OK, ACTION_OK], [PIN_RESET, ACTION_RESET],
                 [PIN_UP2, ACTION_UP], [PIN_DOWN2, ACTION_DOWN], [PIN_OK2, ACTION_OK], [PIN_RESET2, ACTION_RESET]];
    inputs = def.map(([pin, action]) => ({ pin, action, debounceMs: BTN_DEBOUNCE_MS, rawState: false, stableState: false, changedAt: millis(), lastFireAt: 0 }));
    pending = new Array(32).fill(false);
    repeatAt = new Array(32).fill(0); repeatActive = new Array(32).fill(false);
    comboTiming = false; comboLatched = false; comboAt = 0; comboSource = 0;
  }

  function pollInputs() {
    const now = millis();
    const pressed = [], released = [];
    const N = inputs.length;
    for (let i = 0; i < N; i++) {
      const input = inputs[i];
      const active = digitalRead(input.pin) === 1;
      if (active !== input.rawState) { input.rawState = active; input.changedAt = now; }
      if (input.rawState !== input.stableState && now - input.changedAt >= input.debounceMs) {
        input.stableState = input.rawState;
        released[i] = !input.stableState;
        if (input.stableState && now - input.lastFireAt >= RETRIGGER_LOCK_MS) { input.lastFireAt = now; pressed[i] = true; }
      }
    }
    let manualUp = false, manualDown = false, remoteUp = false, remoteDown = false;
    for (let i = 0; i < N; i++) {
      if (inputs[i].pin === PIN_UP) manualUp = inputs[i].stableState;
      if (inputs[i].pin === PIN_DOWN) manualDown = inputs[i].stableState;
      if (inputs[i].pin === PIN_UP2) remoteUp = inputs[i].stableState;
      if (inputs[i].pin === PIN_DOWN2) remoteDown = inputs[i].stableState;
    }
    const source = (manualUp && manualDown) ? 1 : ((remoteUp && remoteDown) ? 2 : 0);
    if (source) {
      lastActivityAt = now;
      for (let i = 0; i < N; i++) if (inputs[i].action === ACTION_UP || inputs[i].action === ACTION_DOWN) pending[i] = false;
      if (!comboTiming || source !== comboSource) { comboTiming = true; comboAt = now; comboSource = source; }
      if (!comboLatched && now - comboAt >= SETTINGS_COMBO_MS) {
        comboLatched = true;
        if (gameMode !== MODE_SETTINGS) enterSettings();
      }
    } else {
      comboTiming = false; comboSource = 0;
    }
    const suppressNavigation = source || comboLatched;
    for (let i = 0; i < N; i++) {
      const nav = inputs[i].action === ACTION_UP || inputs[i].action === ACTION_DOWN;
      if (nav) {
        if (suppressNavigation) pending[i] = false;
        else {
          if (pressed[i]) pending[i] = true;
          if (released[i] && pending[i]) { pending[i] = false; handleAction(inputs[i].action); }
        }
      } else if (pressed[i]) {
        handleAction(inputs[i].action);
      }
    }
    if (!manualUp && !manualDown && !remoteUp && !remoteDown) comboLatched = false;
  }

  // Auto-Repeat fuer UP/DOWN.
  // ORIGINAL: comboHeld ist wahr, sobald IRGENDEIN UP/DOWN-Taster gedrueckt ist -> die Funktion kehrt sofort
  //           zurueck und die Wiederholung wird nie ausgeloest. Mit options.fixAutoRepeat ist es korrigiert.
  function autoRepeatTask() {
    const now = millis();
    let comboHeld = false;
    if (options.fixAutoRepeat) {
      let mu = false, md = false, ru = false, rd = false;
      for (const i of inputs) {
        if (i.pin === PIN_UP) mu = i.stableState; if (i.pin === PIN_DOWN) md = i.stableState;
        if (i.pin === PIN_UP2) ru = i.stableState; if (i.pin === PIN_DOWN2) rd = i.stableState;
      }
      comboHeld = (mu && md) || (ru && rd) || comboLatched;
    } else {
      for (const i of inputs) if ((i.action === ACTION_UP || i.action === ACTION_DOWN) && i.stableState) comboHeld = true;
    }
    if (comboHeld) return;
    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i];
      if (!(input.action === ACTION_UP || input.action === ACTION_DOWN)) continue;
      if (input.stableState) {
        if (!repeatActive[i]) { repeatActive[i] = true; repeatAt[i] = now + REPEAT_DELAY_MS; }
        else if (now - repeatAt[i] >= 0) {
          repeatAt[i] = now + REPEAT_RATE_MS;
          if (options.fixAutoRepeat) pending[i] = false;     // sonst loest das Loslassen noch einmal aus
          handleAction(input.action);
        }
      } else repeatActive[i] = false;
    }
  }

  // =====================================================
  // UART-NACHRICHTEN VOM DISPLAY
  // =====================================================
  function onMessage(type, payload) {
    if (type !== MSG.CMD || payload.length !== 1) return;
    switch (payload[0]) {
      case CMD.SYNC: requestSync(); break;
      case CMD.MENU_UP: handleUp(); break;
      case CMD.MENU_DOWN: handleDown(); break;
      case CMD.MENU_OK: handleOk(); break;
      case CMD.RESET: handleReset(); break;
    }
  }
  function timeAttackTask() {
    if (gameMode !== MODE_TIME_ATTACK) return;
    if (millis() - timeAttackStartedAt >= cfg.timeSec * 1000) endGame(250, timeAttackScore);
  }

  // =====================================================
  // HANDY-WEBSEITE (Server-Logik; die HTML-Seite steht in PAGE_HTML)
  // =====================================================
  const MODE_NAMES = ["Hauptmenue", "Freies Spiel", "Classic Setup", "Classic Setup", "Classic", "Zieljagd", "Zeitdruck", "Spielende", "Einstellungen", "Info / QR"];
  function liveScore() {
    switch (gameMode) {
      case MODE_FREE: return freeScore;
      case MODE_CLASSIC_PLAYING: return playerScore[activePlayer];
      case MODE_TARGET_HUNT: return targetScore;
      case MODE_TIME_ATTACK: return timeAttackScore;
      case MODE_GAME_OVER: return winnerScore();
      default: return 0;
    }
  }
  const displayName = p => (p < MAX_PLAYERS && playerNames[p].length) ? playerNames[p] : "Spieler " + (p + 1);
  function liveJson() {
    return JSON.stringify({
      mode: gameMode, mn: MODE_NAMES[gameMode], sc: liveScore(),
      goal: gameMode === MODE_CLASSIC_PLAYING ? currentClassicTarget() : 0,
      pl: activePlayer, np: setupPlayerCount, pn: displayName(activePlayer),
      sec: gameMode === MODE_TIME_ATTACK ? secondsLeftNow() : 0,
      hits: Math.min(targetHits, 255), tg: (targetHole + 1) * 10, rec: currentRecord(), nr: newRecord ? 1 : 0,
      wn: (gameMode === MODE_GAME_OVER && winnerPlayer < MAX_PLAYERS) ? displayName(winnerPlayer) : "",
      link: uartLink.alive() ? 1 : 0
    });
  }
  const settingsJson = () => JSON.stringify({
    ob: cfg.outerBright, hb: cfg.holeBright, oo: cfg.outerOn ? 1 : 0, ho: cfg.holesOn ? 1 : 0, fx: cfg.effects ? 1 : 0,
    hf: cfg.hitFlashMs, cd: cfg.cooldownMs, ta: cfg.timeSec, sb: cfg.standbySec, ly: cfg.layout
  });
  function applySetting(k, v) {
    if (k === "ob") cfg.outerBright = constrain(v, 0, 100);
    else if (k === "hb") cfg.holeBright = constrain(v, 0, 100);
    else if (k === "oo") cfg.outerOn = v !== 0;
    else if (k === "ho") cfg.holesOn = v !== 0;
    else if (k === "fx") cfg.effects = v !== 0;
    else if (k === "hf") cfg.hitFlashMs = constrain(v, 100, 3000);
    else if (k === "cd") cfg.cooldownMs = constrain(v, 0, 2000);
    else if (k === "ta") cfg.timeSec = constrain(v, 10, 240);
    else if (k === "sb") cfg.standbySec = constrain(v, 0, 300);
    else if (k === "ly") cfg.layout = constrain(v, 0, LAYOUT_COUNT - 1);
  }
  const hexColor = c => "#" + c.map(v => (v < 16 ? "0" : "") + v.toString(16)).join("");
  function parseHexColor(s) {
    let h = String(s);
    if (h.length === 7 && h[0] === "#") h = h.slice(1);
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return unpackRgb(parseInt(h, 16));
  }
  const toInt = s => { const v = parseInt(s, 10); return isNaN(v) ? 0 : v; };

  function b64decode(str, maxOut) {
    let bin;
    try { bin = atob(String(str).replace(/[^A-Za-z0-9+/]/g, "")); } catch (e) { return null; }
    if (bin.length > maxOut) return null;
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Ein HTTP-Aufruf an 192.168.4.1. Ergebnis: {status, type, body}
  function webRequest(method, urlStr, bodyText) {
    let u;
    try { u = new URL(urlStr, "http://192.168.4.1"); } catch (e) { return { status: 404, type: "text/plain", body: "not found" }; }
    const q = u.searchParams;
    const ok = (body, type) => ({ status: 200, type: type || "text/plain", body });
    const json = s => ok(s, "application/json");
    switch (u.pathname) {
      case "/": return ok(typeof PAGE_HTML === "string" ? PAGE_HTML : "<h1>Wurfspiel</h1>", "text/html");
      case "/api/state": return json(liveJson());
      case "/api/btn": {
        const b = q.get("b");
        if (b === "up") handleAction(ACTION_UP);
        else if (b === "down") handleAction(ACTION_DOWN);
        else if (b === "ok") handleAction(ACTION_OK);
        else if (b === "reset") handleAction(ACTION_RESET);
        else if (b === "info") toggleInfo();
        log("Handy-Taste: " + b);
        return ok("ok");
      }
      case "/api/get": return json(settingsJson());
      case "/api/set":
        for (const [k, v] of q.entries()) applySetting(k, toInt(v));
        markSettingsDirty(); ledForceUpdate = true; sendGameState();
        return ok("ok");
      case "/api/rr": clearRecords(); sendGameState(); log("Rekorde geloescht"); return ok("ok");
      case "/api/names": return json(JSON.stringify(playerNames));
      case "/api/setnames":
        for (let i = 0; i < MAX_PLAYERS; i++) if (q.has("n" + i)) playerNames[i] = sanitizeText(q.get("n" + i), LINK_NAME_LEN);
        markSettingsDirty(); cfgDirty = true; sendGameState();
        return ok("ok");
      case "/api/colors":
        return json(JSON.stringify({ h: HOLE_COLOR.map(hexColor), os: outerStyle, oc: hexColor(outerColor) }));
      case "/api/setcolors":
        for (let h = 0; h < 3; h++) { const c = q.has("h" + h) ? parseHexColor(q.get("h" + h)) : null; if (c) HOLE_COLOR[h] = c; }
        { const oc = q.has("oc") ? parseHexColor(q.get("oc")) : null; if (oc) outerColor = oc; }
        if (q.has("os")) outerStyle = constrain(toInt(q.get("os")), 0, 2);
        markSettingsDirty(); cfgDirty = true; ledForceUpdate = true;
        return ok("ok");
      case "/api/imgs": {
        const a = [];
        for (let i = 0; i < IMG_SLOTS; i++) a.push({ ok: imgValid(i) ? 1 : 0, n: imgName(i) });
        return json(JSON.stringify(a));
      }
      case "/img": {
        const slot = toInt(q.get("slot"));
        if (slot < 0 || slot >= IMG_SLOTS || !imgValid(slot)) return { status: 404, type: "text/plain", body: "kein Bild" };
        return ok(FS.files[imgPath(slot, false)], "application/octet-stream");
      }
      case "/api/imgput": {
        const slot = toInt(q.get("slot"));
        if (method !== "POST" || slot < 0 || slot >= IMG_SLOTS || bodyText == null) return { status: 400, type: "text/plain", body: "ungueltig" };
        const data = b64decode(bodyText, IMG_BYTES);
        const name = sanitizeText(q.get("name") || "", IMG_NAME_LEN);
        if (!data || data.length !== IMG_BYTES || !imgSave(slot, data, name)) return { status: 400, type: "text/plain", body: "Fehler" };
        imgSendMask |= (1 << slot);
        log("Bild " + (slot + 1) + " gespeichert (" + name + ")");
        return ok("ok");
      }
      case "/api/imgdel": {
        const slot = toInt(q.get("slot"));
        if (slot >= 0 && slot < IMG_SLOTS) { imgDelete(slot); imgSendMask &= ~(1 << slot); imgDelMask |= (1 << slot); }
        return ok("ok");
      }
      default: return { status: 404, type: "text/plain", body: "not found" };
    }
  }

  // =====================================================
  // SETUP / LOOP
  // =====================================================
  function resetVars() {
    newRecord = false; recordCacheSec = 0; recordCache = 0;
    settingsDirty = false; settingsDirtyAt = 0; cfgDirty = false;
    gameMode = MODE_MENU; menuSelection = 0; setupPlayerCount = 1; setupTargetIndex = 1; activePlayer = 0;
    freeScore = 0; timeAttackScore = 0; playerScore = [0, 0, 0, 0, 0]; targetHole = 0; targetHits = 0; targetScore = 0;
    timeAttackStartedAt = 0; gameOverAt = 0; winnerPlayer = 255; settingSelection = 0; settingEditing = false; infoPage = 0;
    holeHitAt = [0, 0, 0]; holeHitValid = [false, false, false]; holeHitCorrect = [true, true, true];
    lastHitAt = 0; lastHitValid = false; lastHitCorrect = true; lastHitHole = 0;
    lastActivityAt = 0; taPos = 0; taDir = 1; taLastMs = 0; ledForceUpdate = false; lastLedUpdateAt = 0;
    boardLedOn = false; boardLedOffAt = 0;
    pinState = {}; sensorFlag = [false, false, false]; sensorLastUs = [0, 0, 0]; holeAcceptedAt = [0, 0, 0];
    fsReady = false; imgValidMask = 0; imgSendMask = 0; imgDelMask = 0; imgCur = -1; imgPhase = 0; imgOff = 0; imgSeq = 0;
    imgWait = false; imgTries = 0; imgSentAt = 0; imgPauseUntil = 0; imgBuf = new Uint8Array(IMG_BYTES); imgNameBuf = "";
    cfgLastAt = 0; cfgAgainAt = 0; cfgWasAlive = false; lastPingAt = 0; lastStateAt = 0;
    ledsOuter.fill(0); ledsHoles.fill(0); shownOuter.fill(0); shownHoles.fill(0);
    ledScale = 255; ledPowerMw = 0; ledPowerLimited = false;
  }
  function setup() {
    resetVars();
    loadSettings();
    lastActivityAt = millis();
    FS.load(); fsReady = true; imgScan();
    setupInputs();
    requestSync();
    log("Main-ESP gestartet (v5) - WLAN " + WEB_SSID + " -> http://192.168.4.1");
    boardLedFlash(0, 0, 100, 250);
    goToMenu();
    booted = true;
  }
  function loop() {
    if (!booted) return;
    const now = millis();
    sensorTask();
    pollInputs();
    autoRepeatTask();
    imgTask();
    configTask();
    timeAttackTask();
    ledTask();
    boardLedTask();
    settingsTask();
    if (now - lastPingAt >= PING_INTERVAL_MS) { lastPingAt = now; uartLink.send(MSG.PING, null, 0, false); }
    if (now - lastStateAt >= STATE_INTERVAL_MS) { lastStateAt = now; sendGameState(); }
  }

  // =====================================================
  // SCHNITTSTELLE FUER DIE OBERFLAECHE
  // =====================================================
  const PINS = { UP: PIN_UP, DOWN: PIN_DOWN, OK: PIN_OK, RESET: PIN_RESET, UP2: PIN_UP2, DOWN2: PIN_DOWN2, OK2: PIN_OK2, RESET2: PIN_RESET2 };
  return {
    setup, loop, onMessage, options,
    leds: { outer: shownOuter, holes: shownHoles, rawOuter: ledsOuter, rawHoles: ledsHoles,
            holeOffset: HOLE_OFFSET, holeCount: HOLE_COUNT, outerCount: LED_COUNT_OUTER, holesCount: LED_COUNT_HOLES },
    setPin(name, high) { if (pinState) pinState[PINS[name]] = !!high; },
    getPin(name) { return !!(pinState && pinState[PINS[name]]); },
    triggerHole(i) { sensorISR(i); },
    web: webRequest,
    clearStorage() { FS.clear(); },
    status() {
      const now = millis();
      return {
        mode: gameMode, modeName: MODE_NAMES[gameMode], standby: isStandby(now), cfg: Object.assign({}, cfg),
        menuSelection, settingSelection, settingEditing, infoPage, infoPages: infoPageCount(), menuReversed: menuReversed(),
        score: liveScore(), activePlayer, playerCount: setupPlayerCount, targetHole, secondsLeft: gameMode === MODE_TIME_ATTACK ? secondsLeftNow() : 0,
        holeColor: HOLE_COLOR, outerStyle, outerColor, ledScale, ledPowerMw, ledPowerLimited, ledShowCount,
        comboTiming, comboLatched, comboHeldMs: comboTiming ? now - comboAt : 0,
        cooldownLeft: holeAcceptedAt.map(t => Math.max(0, cfg.cooldownMs - (now - t))),
        imgBusy: imgCur >= 0 || imgSendMask !== 0 || imgDelMask !== 0, imgCur, imgOff, imgPhase,
        linkAlive: uartLink.alive(), lastHit: lastHitValid ? { hole: lastHitHole, correct: lastHitCorrect, at: lastHitAt } : null
      };
    },
    constants: { PIN_NAMES: Object.keys(PINS), LED_COUNT_OUTER, LED_COUNT_HOLES, MODE_NAMES }
  };
})();

// ---- 06_page.js ----
const PAGE_HTML = "<!doctype html><html><head><meta charset=utf-8>\n<meta name=viewport content=\"width=device-width,initial-scale=1\"><title>Wurfspiel</title>\n<style>\nbody{font-family:sans-serif;background:#111;color:#eee;margin:0;padding-bottom:40px}\nnav{display:flex;overflow-x:auto;background:#000;position:sticky;top:0;z-index:2}\nnav button{flex:1;min-width:78px;padding:13px 6px;background:none;border:0;border-bottom:3px solid transparent;color:#888;font-size:15px}\nnav button.on{color:#fff;border-color:#0af}\nsection{display:none;padding:14px}section.on{display:block}\nh1{font-size:20px;margin:6px 0 10px}\n.r{background:#222;border-radius:10px;padding:12px;margin:10px 0}\n.r b{display:flex;justify-content:space-between;margin-bottom:8px}\n.k{color:#888;font-size:13px}\ninput[type=range]{width:100%}input[type=checkbox]{width:28px;height:28px}\ninput[type=text],select{width:100%;box-sizing:border-box;font-size:18px;padding:10px;border-radius:8px;border:0;background:#333;color:#fff;margin:4px 0}\ninput[type=color]{width:64px;height:44px;border:0;background:none;padding:0}\nbutton.b{font-size:18px;padding:14px;border:0;border-radius:10px;background:#07a;color:#fff;margin:4px 0}\nbutton.big{font-size:26px;padding:22px 0;width:100%;border:0;border-radius:14px;background:#06a;color:#fff}\nbutton.big:active{background:#09d}\nbutton.red{background:#a22}\n.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.sc{font-size:96px;font-weight:bold;text-align:center;color:#fc0;line-height:1.1}\n.mn{text-align:center;font-size:22px;color:#0af}\n.ex{text-align:center;font-size:18px;color:#ccc;margin-top:6px}\ncanvas{background:#fff;width:120px;height:120px;image-rendering:pixelated;border-radius:6px}\n.row{display:flex;gap:12px;align-items:center}\n</style></head><body>\n<nav id=nv></nav>\n\n<section id=t0><div class=mn id=mn>-</div><div class=sc id=sc>0</div><div class=ex id=ex></div>\n<div class=ex id=lk style=\"color:#f55\"></div></section>\n\n<section id=t1><div class=ex id=ex2 style=\"margin-bottom:12px\"></div>\n<div class=g><button class=big onclick=\"btn('up')\">&#9650; UP</button><button class=big onclick=\"btn('down')\">&#9660; DOWN</button>\n<button class=big onclick=\"btn('ok')\" style=\"background:#0a5\">OK</button><button class=big onclick=\"btn('reset')\" style=\"background:#a22\">RESET</button></div>\n<button class=big onclick=\"btn('info')\" style=\"margin-top:10px;background:#555;font-size:20px;padding:16px 0\">Info / QR-Codes am Display</button>\n<p class=k>Die Tasten wirken wie die Taster am Spiel. Info / QR geht nur im Hauptmenue.</p></section>\n\n<section id=t2><h1>Spielernamen (Classic)</h1><div id=nm></div>\n<button class=b onclick=saveNames()>Namen speichern</button>\n<p class=k>Max. 8 Zeichen. Umlaute werden umschrieben (ae, oe, ue). Leer = P1, P2, ...</p></section>\n\n<section id=t3><h1>LED-Farben</h1><div id=cl></div>\n<div class=r><b>Aussen-LEDs</b><select id=os><option value=0>Regenbogen</option><option value=1>Einfarbig</option><option value=2>Atmend</option></select>\n<div class=row><span>Farbe</span><input type=color id=oc></div></div>\n<button class=b onclick=saveColors()>Farben speichern</button> <button class=\"b red\" onclick=defColors()>Standard</button>\n<p class=k>Die Lochfarben gelten auch fuer die Anzeige im Display (Layouts ARENA und BENTO).</p></section>\n\n<section id=t4><h1>Bilder / QR-Codes</h1>\n<p class=k>Bild waehlen (z. B. QR-Code als Screenshot). Es wird schwarz/weiss gewandelt und am Display unter Info / QR angezeigt.</p>\n<div id=im></div></section>\n\n<section id=t5><h1>Einstellungen</h1><div id=c></div>\n<button class=\"b red\" onclick=\"if(confirm('Alle Zeitdruck-Rekorde loeschen?'))fetch('/api/rr').then(()=>alert('Rekorde geloescht'))\">Rekorde loeschen</button>\n<p class=k>Aenderungen werden automatisch gespeichert.</p></section>\n\n<script>\nconst $=id=>document.getElementById(id);let cur=0;\nconst T=['Live','Steuerung','Spieler','LEDs','Bilder','Einstellungen'];\nT.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>tab(i);$('nv').appendChild(b)});\nfunction tab(n){cur=n;document.querySelectorAll('section').forEach((s,i)=>s.classList.toggle('on',i==n));\ndocument.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i==n));\nif(n==2)loadNames();if(n==3)loadColors();if(n==4)loadImgs()}\nconst j=u=>fetch(u).then(r=>r.json());\nconst mm=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');\nfunction info(d){let e=[];\nif(d.mode==4)e.push('Spieler: '+d.pn+' ('+(d.pl+1)+'/'+d.np+') - Ziel '+d.goal);\nif(d.mode==5)e.push('Ziel-Loch '+d.tg+' - Treffer '+d.hits);\nif(d.mode==6)e.push('Restzeit '+mm(d.sec));\nif(d.mode==7)e.push(d.wn?'Gewinner: '+d.wn:'Runde beendet');\nif(d.rec&&(d.mode==6||d.mode==7))e.push('Rekord '+d.rec+(d.nr?' - NEUER REKORD!':''));\nreturn e.join(' | ')}\nasync function poll(){try{const d=await j('/api/state');\n$('mn').textContent=d.mn;$('sc').textContent=d.sc;$('ex').textContent=info(d);$('ex2').textContent=d.mn+' - '+d.sc+' Punkte';\n$('lk').textContent=d.link?'':'Display nicht verbunden'}catch(e){$('lk').textContent='Keine Verbindung zum Spiel'}\nsetTimeout(poll,cur<2?600:2500)}\nconst btn=b=>fetch('/api/btn?b='+b);\n/* Spielernamen */\nasync function loadNames(){const a=await j('/api/names');$('nm').innerHTML='';\na.forEach((n,i)=>{const e=document.createElement('div');e.className='r';\ne.innerHTML='<span class=k>Spieler '+(i+1)+'</span><input type=text maxlength=8 placeholder=\"P'+(i+1)+'\" value=\"'+n+'\">';$('nm').appendChild(e)})}\nasync function saveNames(){const q=[...document.querySelectorAll('#nm input')].map((e,i)=>'n'+i+'='+encodeURIComponent(e.value)).join('&');\nawait fetch('/api/setnames?'+q);loadNames()}\n/* Farben */\nasync function loadColors(){const d=await j('/api/colors');$('cl').innerHTML='';\nd.h.forEach((c,i)=>{const e=document.createElement('div');e.className='r row';\ne.innerHTML='<input type=color value=\"'+c+'\"><span>Loch '+(i+1)*10+' Punkte</span>';$('cl').appendChild(e)});\n$('os').value=d.os;$('oc').value=d.oc}\nasync function saveColors(){const q=[...document.querySelectorAll('#cl input')].map((e,i)=>'h'+i+'='+e.value.slice(1)).join('&');\nawait fetch('/api/setcolors?'+q+'&os='+$('os').value+'&oc='+$('oc').value.slice(1))}\nasync function defColors(){await fetch('/api/setcolors?h0=0078ff&h1=c800ff&h2=ff8c00&os=0&oc=0096ff');loadColors()}\n/* Bilder */\nconst W=176,RB=22,pend={};\nfunction bitsToCanvas(bits,cv){const x=cv.getContext('2d'),im=x.createImageData(W,W);\nfor(let y=0;y<W;y++)for(let i=0;i<W;i++){const on=(bits[y*RB+(i>>3)]>>(7-(i&7)))&1,o=(y*W+i)*4;\nim.data[o]=im.data[o+1]=im.data[o+2]=on?0:255;im.data[o+3]=255}x.putImageData(im,0,0)}\nfunction imgToBits(img){const c=document.createElement('canvas');c.width=c.height=W;const x=c.getContext('2d');\nx.fillStyle='#fff';x.fillRect(0,0,W,W);const s=Math.min(W/img.width,W/img.height),w=img.width*s,h=img.height*s;\nx.drawImage(img,(W-w)/2,(W-h)/2,w,h);const d=x.getImageData(0,0,W,W).data,o=new Uint8Array(RB*W);\nfor(let y=0;y<W;y++)for(let i=0;i<W;i++){const k=(y*W+i)*4;if(0.299*d[k]+0.587*d[k+1]+0.114*d[k+2]<128)o[y*RB+(i>>3)]|=0x80>>(i&7)}return o}\nasync function loadImgs(){const a=await j('/api/imgs');$('im').innerHTML='';\nfor(let s=0;s<a.length;s++){const e=document.createElement('div');e.className='r';\ne.innerHTML='<b>Platz '+(s+1)+'<span class=k>'+(a[s].ok?a[s].n:'leer')+'</span></b>'\n+'<div class=row><canvas id=cv'+s+' width=176 height=176></canvas><div style=\"flex:1\"><input type=text id=nn'+s+' maxlength=16 placeholder=\"Name\" value=\"'+(a[s].ok?a[s].n:'')+'\">'\n+'<input type=file accept=\"image/*\" id=fl'+s+'></div></div>'\n+'<button class=b onclick=\"sendImg('+s+')\">Auf Display speichern</button> <button class=\"b red\" onclick=\"delImg('+s+')\">Loeschen</button>';\n$('im').appendChild(e);const cv=$('cv'+s);\nif(a[s].ok){const r=await fetch('/img?slot='+s);bitsToCanvas(new Uint8Array(await r.arrayBuffer()),cv)}\n$('fl'+s).onchange=ev=>{const f=ev.target.files[0];if(!f)return;const u=URL.createObjectURL(f),im=new Image();\nim.onload=()=>{pend[s]=imgToBits(im);bitsToCanvas(pend[s],cv);URL.revokeObjectURL(u)};im.src=u}}}\nasync function sendImg(s){if(!pend[s]){alert('Erst ein Bild waehlen');return}\nlet b='';const a=pend[s];for(let i=0;i<a.length;i+=1024)b+=String.fromCharCode.apply(null,a.subarray(i,i+1024));\nconst r=await fetch('/api/imgput?slot='+s+'&name='+encodeURIComponent($('nn'+s).value),{method:'POST',headers:{'Content-Type':'text/plain'},body:btoa(b)});\nalert(r.ok?'Gespeichert. Das Display bekommt das Bild gleich.':'Fehler beim Speichern');delete pend[s];loadImgs()}\nasync function delImg(s){if(!confirm('Bild loeschen?'))return;await fetch('/api/imgdel?slot='+s);delete pend[s];loadImgs()}\n/* Einstellungen */\nconst F=[['ob','Helligkeit Aussen (%)',0,100,5],['hb','Helligkeit Loecher (%)',0,100,5],\n['oo','Aussen-LEDs',0,1,1],['ho','Loch-LEDs',0,1,1],['fx','Effekte / Animation',0,1,1],\n['hf','Treffer-Leuchtdauer (ms)',100,3000,100],['cd','Sperrzeit pro Loch (ms)',0,2000,100],\n['ta','Zeitdruck-Dauer (s)',10,240,10],['sb','Standby nach (s, 0=aus)',0,300,10],\n['ly','Display-Layout (0-4)',0,4,1]];\nfetch('/api/get').then(r=>r.json()).then(d=>{F.forEach(([k,n,lo,hi,st])=>{\nconst e=document.createElement('div');e.className='r';const t=hi==1;\ne.innerHTML='<b>'+n+'<span id=v'+k+'>'+d[k]+'</span></b><input type='+(t?'checkbox':'range')+\n' min='+lo+' max='+hi+' step='+st+' value='+d[k]+((t&&d[k])?' checked':'')+'>';\n$('c').appendChild(e);const i=e.querySelector('input');\ni.oninput=()=>{$('v'+k).textContent=t?(i.checked?1:0):i.value};\ni.onchange=()=>fetch('/api/set?'+k+'='+(t?(i.checked?1:0):i.value))})});\ntab(0);poll();\n<\/script></body></html>\n";

// ---- 07_sim.js ----
// =====================================================================
//  SIMULATOR: virtuelle Zeit, Schleife beider ESPs, Eingaben, Handy-Anbindung
// =====================================================================
const Sim = (function () {
  const STEP_MS = 2;                 // Schrittweite der virtuellen Zeit (die ESP-Schleife laeuft in Wirklichkeit viel schneller)
  const MIN_HOLD_MS = 100;           // kuerzeste Tastenbetaetigung (entprellt wird erst nach 45 ms)
  let simTime = 0;
  let powered = false;
  const pressedAt = {};
  const releases = [];               // {name, at}
  setClock(() => simTime);

  function stepOnce() {
    simTime += STEP_MS;
    for (let i = releases.length - 1; i >= 0; i--) {
      if (releases[i].at <= simTime) { Main.setPin(releases[i].name, false); releases.splice(i, 1); }
    }
    Link.pump();
    Main.loop();
    Disp.loop();
  }
  function advance(ms) {
    if (!powered) return;
    let left = ms;
    while (left > 0) {
      const d = Math.min(STEP_MS, left);
      if (d < STEP_MS) { simTime += d; left = 0; Link.pump(); Main.loop(); Disp.loop(); break; }
      stepOnce(); left -= STEP_MS;
    }
  }

  function powerOn() {
    Link.reset();
    Hooks.boardLed(0, 0, 0);
    Disp.reset();
    Main.setup();
    Disp.setup();
    powered = true;
  }
  function resetMain() { Link.queue.length = 0; Link.acks.length = 0; Link.lastRxMain = -1e9; Main.setup(); }
  function resetDisplay() { Disp.reset(); Link.lastRxDisp = -1e9; Disp.setup(); }
  function factoryReset() { Store.clearAll(); Main.clearStorage(); powerOn(); }
  function powerOff() { powered = false; releases.length = 0; }

  function press(name) { pressedAt[name] = simTime; Main.setPin(name, true); }
  function release(name) {
    const held = simTime - (pressedAt[name] === undefined ? -1e9 : pressedAt[name]);
    if (held >= MIN_HOLD_MS) Main.setPin(name, false);
    else releases.push({ name, at: simTime + (MIN_HOLD_MS - held) });
  }
  function tap(name, holdMs) { press(name); releases.push({ name, at: simTime + (holdMs || 120) }); }
  function hit(i) { Main.triggerHole(i); }
  // UP + DOWN gleichzeitig 1,2 s halten (Einstellungen oeffnen); Quelle 0 = Taster am Spiel, 1 = Fernbedienung
  function settingsCombo(remote) {
    const u = remote ? 'UP2' : 'UP', d = remote ? 'DOWN2' : 'DOWN';
    press(u); press(d);
    releases.push({ name: u, at: simTime + 1200 }); releases.push({ name: d, at: simTime + 1200 });
  }

  // fetch() fuer die Handy-Seite (laeuft im iframe): wie ein HTTP-Aufruf, mit kleiner Verzoegerung
  function fetchShim(url, opt) {
    const method = (opt && opt.method) || 'GET';
    const body = opt && opt.body != null ? String(opt.body) : null;
    return new Promise(resolve => {
      setTimeout(() => {
        if (!Link.connected && false) { /* Handy haengt am WLAN des Main-ESP, unabhaengig vom Display-Kabel */ }
        const r = Main.web(method, String(url), body);
        let b = r.body;
        resolve(new Response(b, { status: r.status, headers: { 'Content-Type': r.type } }));
      }, 25);
    });
  }

  return {
    advance, powerOn, powerOff, resetMain, resetDisplay, factoryReset, press, release, tap, hit, settingsCombo, fetch: fetchShim,
    now: () => simTime, isOn: () => powered,
    web: (m, u, b) => Main.web(m, u, b)
  };
})();

