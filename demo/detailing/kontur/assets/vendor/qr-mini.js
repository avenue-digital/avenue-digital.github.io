/* qr-mini.js - compact standalone QR encoder (ISO/IEC 18004, byte mode UTF-8, V1..V8, EC L/M)
 * Zero dependencies, zero CDN, SVG and Canvas rendering.
 */
(function (root) {
  "use strict";

  var EXP = new Array(512);
  var LOG = new Array(256);
  (function initGF() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 256) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenPoly(ecLen) {
    var poly = [1];
    for (var i = 0; i < ecLen; i++) {
      var next = new Array(poly.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      var rootVal = EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], rootVal);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGenPoly(ecLen);
    var res = new Array(ecLen);
    for (var r = 0; r < ecLen; r++) res[r] = 0;
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res.shift();
      res.push(0);
      if (factor !== 0) {
        for (var j = 0; j < ecLen; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  // [totalDataCW, ecPerBlock, g1Blocks, g1DataCW, g2Blocks, g2DataCW]
  var EC_TABLE = {
    L: [
      null,
      [19, 7, 1, 19, 0, 0],
      [34, 10, 1, 34, 0, 0],
      [55, 15, 1, 55, 0, 0],
      [80, 20, 1, 80, 0, 0],
      [108, 26, 1, 108, 0, 0],
      [136, 18, 2, 68, 0, 0],
      [156, 20, 2, 78, 0, 0],
      [194, 24, 2, 97, 0, 0]
    ],
    M: [
      null,
      [16, 10, 1, 16, 0, 0],
      [28, 16, 1, 28, 0, 0],
      [44, 26, 1, 44, 0, 0],
      [64, 18, 2, 32, 0, 0],
      [86, 24, 2, 43, 0, 0],
      [108, 16, 4, 27, 0, 0],
      [124, 18, 4, 31, 0, 0],
      [154, 22, 2, 38, 2, 39]
    ]
  };

  var ALIGN = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42]
  ];

  var VERSION_BITS = { 7: 0x07c94, 8: 0x085bc };
  var EC_FMT = { L: 1, M: 0 };

  function toUtf8Bytes(str) {
    var s = String(str == null ? "" : str);
    if (typeof TextEncoder !== "undefined") {
      return Array.prototype.slice.call(new TextEncoder().encode(s));
    }
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        var c2 = s.charCodeAt(++i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function pushBits(arr, val, len) {
    for (var i = len - 1; i >= 0; i--) arr.push((val >>> i) & 1);
  }

  function chooseVersion(byteLen, ec) {
    var tbl = EC_TABLE[ec];
    for (var v = 1; v <= 8; v++) {
      if (byteLen + 2 <= tbl[v][0]) return v;
    }
    return 0;
  }

  function buildCodewords(bytes, version, ec) {
    var spec = EC_TABLE[ec][version];
    var totalDataCW = spec[0];
    var ecPerBlock = spec[1];
    var g1Count = spec[2], g1Len = spec[3];
    var g2Count = spec[4], g2Len = spec[5];

    var bits = [];
    pushBits(bits, 4, 4); // byte mode
    pushBits(bits, bytes.length, 8); // V1..V9 char count
    for (var i = 0; i < bytes.length; i++) pushBits(bits, bytes[i], 8);

    var maxBits = totalDataCW * 8;
    var term = Math.min(4, maxBits - bits.length);
    for (var t = 0; t < term; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    var dataCW = [];
    for (var b = 0; b < bits.length; b += 8) {
      var byte = 0;
      for (var k = 0; k < 8; k++) byte = (byte << 1) | bits[b + k];
      dataCW.push(byte);
    }
    var pads = [0xec, 0x11], pi = 0;
    while (dataCW.length < totalDataCW) {
      dataCW.push(pads[pi % 2]);
      pi++;
    }

    var blocks = [], ecBlocks = [], offset = 0, maxDataLen = 0;
    for (var i1 = 0; i1 < g1Count; i1++) {
      var blk1 = dataCW.slice(offset, offset + g1Len);
      offset += g1Len;
      blocks.push(blk1);
      ecBlocks.push(rsEncode(blk1, ecPerBlock));
      if (blk1.length > maxDataLen) maxDataLen = blk1.length;
    }
    for (var i2 = 0; i2 < g2Count; i2++) {
      var blk2 = dataCW.slice(offset, offset + g2Len);
      offset += g2Len;
      blocks.push(blk2);
      ecBlocks.push(rsEncode(blk2, ecPerBlock));
      if (blk2.length > maxDataLen) maxDataLen = blk2.length;
    }

    var out = [];
    for (var c = 0; c < maxDataLen; c++) {
      for (var m = 0; m < blocks.length; m++) {
        if (c < blocks[m].length) out.push(blocks[m][c]);
      }
    }
    for (var e = 0; e < ecPerBlock; e++) {
      for (var n = 0; n < ecBlocks.length; n++) {
        out.push(ecBlocks[n][e]);
      }
    }
    return out;
  }

  function formatBits(ec, mask) {
    var data = (EC_FMT[ec] << 3) | mask;
    var rem = data << 10;
    for (var i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  }

  function makeGrid(size, fill) {
    var g = new Array(size);
    for (var r = 0; r < size; r++) {
      var row = new Array(size);
      for (var c = 0; c < size; c++) row[c] = fill;
      g[r] = row;
    }
    return g;
  }

  function drawFinder(mods, isFn, size, r0, c0) {
    for (var dr = -1; dr <= 7; dr++) {
      for (var dc = -1; dc <= 7; dc++) {
        var r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        var inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        var dark = false;
        if (inOuter) {
          var border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          var inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          dark = border || inner;
        }
        mods[r][c] = dark;
        isFn[r][c] = true;
      }
    }
  }

  function drawAlignment(mods, isFn, r0, c0) {
    for (var dr = -2; dr <= 2; dr++) {
      for (var dc = -2; dc <= 2; dc++) {
        var d = Math.max(Math.abs(dr), Math.abs(dc));
        mods[r0 + dr][c0 + dc] = (d === 2 || d === 0);
        isFn[r0 + dr][c0 + dc] = true;
      }
    }
  }

  function drawFormat(mods, isFn, size, ec, mask) {
    var bits = formatBits(ec, mask);
    var topLeftR = [8, 8, 8, 8, 8, 8, 8, 8, 7, 5, 4, 3, 2, 1, 0];
    var topLeftC = [0, 1, 2, 3, 4, 5, 7, 8, 8, 8, 8, 8, 8, 8, 8];
    for (var i = 0; i < 15; i++) {
      var val = ((bits >>> (14 - i)) & 1) === 1;
      mods[topLeftR[i]][topLeftC[i]] = val;
      isFn[topLeftR[i]][topLeftC[i]] = true;
      if (i < 7) {
        mods[size - 1 - i][8] = val;
        isFn[size - 1 - i][8] = true;
      } else {
        mods[8][size - 15 + i] = val;
        isFn[8][size - 15 + i] = true;
      }
    }
  }

  function drawVersion(mods, isFn, size, version) {
    var bits = VERSION_BITS[version];
    if (!bits) return;
    for (var i = 0; i < 18; i++) {
      var val = ((bits >>> i) & 1) === 1;
      var a = size - 11 + (i % 3);
      var b = Math.floor(i / 3);
      mods[a][b] = val;
      isFn[a][b] = true;
      mods[b][a] = val;
      isFn[b][a] = true;
    }
  }

  function penalty(mods) {
    var n = mods.length, score = 0, dark = 0;
    for (var r = 0; r < n; r++) {
      var runH = 1, runV = 1, bitsH = "", bitsV = "";
      for (var c = 0; c < n; c++) {
        if (mods[r][c]) dark++;
        if (c > 0) {
          if (mods[r][c] === mods[r][c - 1]) runH++;
          else { if (runH >= 5) score += 3 + (runH - 5); runH = 1; }
          if (mods[c][r] === mods[c - 1][r]) runV++;
          else { if (runV >= 5) score += 3 + (runV - 5); runV = 1; }
        }
        bitsH += mods[r][c] ? "1" : "0";
        bitsV += mods[c][r] ? "1" : "0";
        if (r < n - 1 && c < n - 1) {
          var v = mods[r][c];
          if (v === mods[r][c + 1] && v === mods[r + 1][c] && v === mods[r + 1][c + 1]) score += 3;
        }
      }
      if (runH >= 5) score += 3 + (runH - 5);
      if (runV >= 5) score += 3 + (runV - 5);
      score += countFinderLike(bitsH) * 40 + countFinderLike(bitsV) * 40;
    }
    var pct = (dark * 100) / (n * n);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function countFinderLike(s) {
    var count = 0;
    var patterns = ["10111010000", "00001011101"];
    for (var p = 0; p < 2; p++) {
      var idx = s.indexOf(patterns[p]);
      while (idx !== -1) {
        count++;
        idx = s.indexOf(patterns[p], idx + 4);
      }
    }
    return count;
  }

  function buildMatrix(version, ec, codewords, mask) {
    var size = version * 4 + 17;
    var mods = makeGrid(size, false);
    var isFn = makeGrid(size, false);

    drawFinder(mods, isFn, size, 0, 0);
    drawFinder(mods, isFn, size, size - 7, 0);
    drawFinder(mods, isFn, size, 0, size - 7);

    for (var i = 8; i < size - 8; i++) {
      var t = i % 2 === 0;
      mods[6][i] = t; isFn[6][i] = true;
      mods[i][6] = t; isFn[i][6] = true;
    }
    mods[size - 8][8] = true;
    isFn[size - 8][8] = true;

    var coords = ALIGN[version];
    for (var rIdx = 0; rIdx < coords.length; rIdx++) {
      for (var cIdx = 0; cIdx < coords.length; cIdx++) {
        var ar = coords[rIdx], ac = coords[cIdx];
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
        drawAlignment(mods, isFn, ar, ac);
      }
    }

    drawFormat(mods, isFn, size, ec, mask);
    if (version >= 7) drawVersion(mods, isFn, size, version);

    var bitIdx = 0, totalBits = codewords.length * 8, up = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var step = 0; step < size; step++) {
        var r = up ? (size - 1 - step) : step;
        for (var dx = 0; dx < 2; dx++) {
          var c = col - dx;
          if (isFn[r][c]) continue;
          var dark = false;
          if (bitIdx < totalBits) {
            dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          mods[r][c] = maskFn(mask, r, c) ? !dark : dark;
        }
      }
      up = !up;
    }
    return mods;
  }

  function encode(text, ecLevel) {
    var bytes = toUtf8Bytes(text);
    var ec = ecLevel === "L" ? "L" : "M";
    var version = chooseVersion(bytes.length, ec);
    if (!version && ec === "M") {
      ec = "L";
      version = chooseVersion(bytes.length, ec);
    }
    if (!version) {
      bytes = bytes.slice(0, EC_TABLE.L[8][0] - 2);
      version = 8;
      ec = "L";
    }
    var codewords = buildCodewords(bytes, version, ec);
    var bestMask = 0, bestScore = Infinity, bestMods = null;
    for (var m = 0; m < 8; m++) {
      var cand = buildMatrix(version, ec, codewords, m);
      var sc = penalty(cand);
      if (sc < bestScore) { bestScore = sc; bestMask = m; bestMods = cand; }
    }
    return { version: version, size: version * 4 + 17, ec: ec, mask: bestMask, modules: bestMods };
  }

  function toSVG(text, opts) {
    opts = opts || {};
    var qr = encode(text, opts.ec || "M");
    var margin = opts.margin != null ? opts.margin : 3;
    var vb = qr.size + margin * 2;
    var fg = opts.fg || "#141414";
    var bg = opts.bg || "#FFFFFF";
    var px = opts.size ? ' width="' + opts.size + '" height="' + opts.size + '"' : "";
    var aria = opts.label ? ' role="img" aria-label="' + String(opts.label).replace(/"/g, "&quot;") + '"' : ' aria-hidden="true"';
    var d = "";
    for (var r = 0; r < qr.size; r++) {
      for (var c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) d += "M" + (c + margin) + "," + (r + margin) + "h1v1h-1z";
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vb + " " + vb + '"' + px + aria + ' shape-rendering="crispEdges">' +
      '<rect width="' + vb + '" height="' + vb + '" fill="' + bg + '"/>' +
      '<path d="' + d + '" fill="' + fg + '"/></svg>';
  }

  function drawCanvas(target, text, x, y, drawSize, opts) {
    opts = opts || {};
    var ctx = target && target.getContext ? target.getContext("2d") : target;
    if (!ctx) return null;
    var qr = encode(text, opts.ec || "M");
    var margin = opts.margin != null ? opts.margin : 3;
    var totalMods = qr.size + margin * 2;
    var fg = opts.fg || "#141414";
    var bg = opts.bg || "#FFFFFF";
    var cell = Math.max(1, Math.floor(drawSize / totalMods));
    var actual = cell * totalMods;
    var ox = Math.round(x + (drawSize - actual) / 2);
    var oy = Math.round(y + (drawSize - actual) / 2);

    ctx.fillStyle = bg;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(drawSize), Math.round(drawSize));
    ctx.fillStyle = fg;
    for (var r = 0; r < qr.size; r++) {
      for (var c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) ctx.fillRect(ox + (c + margin) * cell, oy + (r + margin) * cell, cell, cell);
      }
    }
    return qr;
  }

  function makeCanvas(text, opts) {
    opts = opts || {};
    var size = opts.size || 320;
    var cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    drawCanvas(cv, text, 0, 0, size, opts);
    return cv;
  }

  var api = { encode: encode, toSVG: toSVG, drawCanvas: drawCanvas, makeCanvas: makeCanvas };
  root.QRMini = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
