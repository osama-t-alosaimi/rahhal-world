/* رحّال العالم — مولّد QR محلي صغير (Byte mode, ECC M, إصدارات 1–10)
   لا مكتبة خارجية ولا خدمة شبكية: الرابط لا يغادر الجهاز.
   جدول كتل Reed–Solomon القياسي لمواصفة QR (عدد الكتل، إجمالي كلمات الكتلة، كلمات البيانات). */
(function () {
"use strict";
var RS_BLOCKS_M = [
  [[1, 26, 16]],
  [[1, 44, 28]],
  [[1, 70, 44]],
  [[2, 50, 32]],
  [[2, 67, 43]],
  [[4, 43, 27]],
  [[4, 49, 31]],
  [[2, 60, 38], [2, 61, 39]],
  [[3, 58, 36], [2, 59, 37]],
  [[4, 69, 43], [1, 70, 44]]
];
var ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
var REMAINDER = [0, 7, 7, 7, 7, 7, 0, 0, 0, 0];
var VERSION_INFO = { 7: 0x07C94, 8: 0x085BC, 9: 0x09A99, 10: 0x0A4D3 };

/* GF(256) بمتعدد الحدود البدائي x^8+x^4+x^3+x^2+1 */
var EXP = new Array(512), LOG = new Array(256);
(function () {
  var x = 1;
  for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
  for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
})();
function gmul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
function rsGenerator(deg) {
  var poly = [1];
  for (var i = 0; i < deg; i++) {
    var next = new Array(poly.length + 1).fill(0);
    for (var j = 0; j < poly.length; j++) {
      next[j] ^= gmul(poly[j], EXP[i]);
      next[j + 1] ^= poly[j];
    }
    poly = next;
  }
  return poly; /* معاملات بترتيب تصاعدي، الأخير 1 */
}
function rsEncode(data, ecLen) {
  var gen = rsGenerator(ecLen);
  var res = new Array(ecLen).fill(0);
  data.forEach(function (b) {
    var factor = b ^ res.shift();
    res.push(0);
    for (var i = 0; i < ecLen; i++) res[i] ^= gmul(gen[i], factor);
  });
  return res;
}
function utf8Bytes(str) {
  var out = [];
  for (var i = 0; i < str.length; i++) {
    var c = str.codePointAt(i);
    if (c > 0xFFFF) i++;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}
function dataCapacity(version) {
  return RS_BLOCKS_M[version - 1].reduce(function (s, b) { return s + b[0] * b[2]; }, 0);
}
function buildDataCodewords(bytes, version) {
  var cap = dataCapacity(version);
  var bits = [];
  function push(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); }
  push(0x4, 4); /* byte mode */
  push(bytes.length, version >= 10 ? 16 : 8);
  bytes.forEach(function (b) { push(b, 8); });
  var capBits = cap * 8;
  push(0, Math.min(4, capBits - bits.length)); /* terminator */
  while (bits.length % 8) bits.push(0);
  var pads = [0xEC, 0x11], pi = 0;
  while (bits.length < capBits) { push(pads[pi++ % 2], 8); }
  var words = [];
  for (var i = 0; i < bits.length; i += 8) {
    var w = 0; for (var j = 0; j < 8; j++) w = (w << 1) | bits[i + j];
    words.push(w);
  }
  return words;
}
function interleave(words, version) {
  var blocks = [], offset = 0;
  RS_BLOCKS_M[version - 1].forEach(function (g) {
    for (var i = 0; i < g[0]; i++) {
      var data = words.slice(offset, offset + g[2]); offset += g[2];
      blocks.push({ data: data, ec: rsEncode(data, g[1] - g[2]) });
    }
  });
  var out = [], maxData = Math.max.apply(null, blocks.map(function (b) { return b.data.length; }));
  var maxEc = Math.max.apply(null, blocks.map(function (b) { return b.ec.length; }));
  for (var i = 0; i < maxData; i++) blocks.forEach(function (b) { if (i < b.data.length) out.push(b.data[i]); });
  for (var j = 0; j < maxEc; j++) blocks.forEach(function (b) { if (j < b.ec.length) out.push(b.ec[j]); });
  return out;
}
function formatBits(mask) {
  var data = mask; /* ECC M مؤشره 00 */
  var d = data << 10;
  for (var i = 14; i >= 10; i--) if ((d >> i) & 1) d ^= 0x537 << (i - 10);
  return ((data << 10) | d) ^ 0x5412;
}
/* يعيد {size, modules: [[bool]]} أو null إن تجاوز النص السعة */
function encode(text) {
  var bytes = utf8Bytes(String(text));
  var version = 0;
  for (var v = 1; v <= 10; v++) {
    var header = v >= 10 ? 20 : 12;
    if (header + bytes.length * 8 <= dataCapacity(v) * 8) { version = v; break; }
  }
  if (!version) return null;
  var size = version * 4 + 17;
  var mod = [], reserved = [];
  for (var y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); reserved.push(new Array(size).fill(false)); }
  function set(x, yy, val) { if (x >= 0 && x < size && yy >= 0 && yy < size) { mod[yy][x] = !!val; reserved[yy][x] = true; } }
  function finder(cx, cy) {
    for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
      var d = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, d !== 2 && d !== 4);
    }
  }
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  for (var i = 0; i < size; i++) {
    if (!reserved[6][i]) set(i, 6, i % 2 === 0);
    if (!reserved[i][6]) set(6, i, i % 2 === 0);
  }
  var centers = ALIGN[version - 1];
  centers.forEach(function (cy) {
    centers.forEach(function (cx) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) return;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
        set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    });
  });
  /* حجز مناطق معلومات الصيغة والإصدار */
  for (var f = 0; f < 9; f++) { reserved[8][f] = true; reserved[f][8] = true; }
  for (var f2 = 0; f2 < 8; f2++) { reserved[8][size - 1 - f2] = true; reserved[size - 1 - f2][8] = true; }
  set(8, size - 8, true); /* الوحدة الداكنة */
  if (version >= 7) {
    var vi = VERSION_INFO[version];
    for (var k = 0; k < 18; k++) {
      var bit = ((vi >> k) & 1) === 1;
      set(Math.floor(k / 3), size - 11 + (k % 3), bit);
      set(size - 11 + (k % 3), Math.floor(k / 3), bit);
    }
  }
  /* البيانات بقناع 0: (صف+عمود) زوجي يُقلب */
  var codewords = interleave(buildDataCodewords(bytes, version), version);
  var bits = [];
  codewords.forEach(function (w) { for (var i = 7; i >= 0; i--) bits.push((w >> i) & 1); });
  for (var r = 0; r < REMAINDER[version - 1]; r++) bits.push(0);
  var bi = 0, upward = true;
  for (var col = size - 1; col > 0; col -= 2) {
    if (col === 6) col = 5;
    for (var rowStep = 0; rowStep < size; rowStep++) {
      var row = upward ? size - 1 - rowStep : rowStep;
      for (var dc = 0; dc < 2; dc++) {
        var x = col - dc;
        if (reserved[row][x]) continue;
        var bit = bi < bits.length ? bits[bi++] : 0;
        if ((row + x) % 2 === 0) bit ^= 1;
        mod[row][x] = bit === 1;
      }
    }
    upward = !upward;
  }
  /* معلومات الصيغة */
  var fmt = formatBits(0);
  function fbit(i) { return ((fmt >> i) & 1) === 1; }
  for (var a = 0; a <= 5; a++) set(8, a, fbit(a));
  set(8, 7, fbit(6)); set(8, 8, fbit(7)); set(7, 8, fbit(8));
  for (var b = 9; b < 15; b++) set(14 - b, 8, fbit(b));
  for (var c = 0; c < 8; c++) set(size - 1 - c, 8, fbit(c));
  for (var d2 = 8; d2 < 15; d2++) set(8, size - 15 + d2, fbit(d2));
  set(8, size - 8, true);
  return { size: size, version: version, modules: mod };
}
function toSVG(text, px) {
  var qr = encode(text);
  if (!qr) return "";
  var quiet = 4, total = qr.size + quiet * 2, path = "";
  qr.modules.forEach(function (row, y) {
    row.forEach(function (dark, x) {
      if (dark) path += "M" + (x + quiet) + " " + (y + quiet) + "h1v1h-1z";
    });
  });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + " " + total +
    '" width="' + (px || 220) + '" height="' + (px || 220) + '" role="img" aria-label="QR">' +
    '<rect width="' + total + '" height="' + total + '" fill="#fff"/>' +
    '<path d="' + path + '" fill="#10222a"/></svg>';
}
window.RahhalQR = { encode: encode, toSVG: toSVG };
})();
