/**
 * Lightweight Self-Contained QR Code Generator (ISO/IEC 18004, Versions 1-10, Byte Mode)
 * Zero external dependencies — works offline and online for print-ready SVG/PNG export.
 */
(function (global) {
  'use strict';

  // GF(256) exp & log tables with primitive polynomial 0x11D
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      EXP[i] = EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version specs for Versions 1..10: [totalCodewords, ecPerBlock, blocksGroup1, dataPerBlock1, blocksGroup2, dataPerBlock2]
  // Indexed by EC level: L=0, M=1, Q=2, H=3
  const RS_TABLE = {
    L: [
      null,
      [26, 7, 1, 19, 0, 0],
      [44, 10, 1, 34, 0, 0],
      [70, 15, 1, 55, 0, 0],
      [100, 20, 1, 80, 0, 0],
      [134, 26, 1, 108, 0, 0],
      [172, 18, 2, 68, 0, 0],
      [196, 20, 2, 78, 0, 0],
      [242, 24, 2, 97, 0, 0],
      [292, 30, 2, 116, 0, 0],
      [346, 18, 2, 68, 2, 69]
    ],
    M: [
      null,
      [26, 10, 1, 16, 0, 0],
      [44, 16, 1, 28, 0, 0],
      [70, 26, 1, 44, 0, 0],
      [100, 18, 2, 32, 0, 0],
      [134, 24, 2, 43, 0, 0],
      [172, 16, 4, 27, 0, 0],
      [196, 18, 4, 31, 0, 0],
      [242, 22, 2, 38, 2, 39],
      [292, 22, 3, 36, 2, 37],
      [346, 26, 4, 43, 1, 44]
    ],
    Q: [
      null,
      [26, 13, 1, 13, 0, 0],
      [44, 22, 1, 22, 0, 0],
      [70, 18, 2, 17, 0, 0],
      [100, 26, 2, 24, 0, 0],
      [134, 18, 2, 15, 2, 16],
      [172, 24, 4, 19, 0, 0],
      [196, 18, 2, 14, 4, 15],
      [242, 22, 4, 18, 2, 19],
      [292, 20, 4, 16, 4, 17],
      [346, 24, 6, 19, 2, 20]
    ],
    H: [
      null,
      [26, 17, 1, 9, 0, 0],
      [44, 28, 1, 16, 0, 0],
      [70, 22, 2, 13, 0, 0],
      [100, 16, 4, 9, 0, 0],
      [134, 22, 2, 11, 2, 12],
      [172, 28, 4, 15, 0, 0],
      [196, 26, 4, 13, 1, 14],
      [242, 26, 4, 14, 2, 15],
      [292, 24, 4, 12, 4, 13],
      [346, 28, 6, 15, 2, 16]
    ]
  };

  const ALIGN_POS = [
    [],
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  const EC_LEVEL_BITS = { L: 1, M: 0, Q: 3, H: 2 };

  function encodeUtf8(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function pickVersion(byteLen, ecLevel) {
    const table = RS_TABLE[ecLevel];
    for (let v = 1; v <= 10; v++) {
      const spec = table[v];
      const dataCap = spec[2] * spec[3] + spec[4] * spec[5];
      const charCountBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + charCountBits + byteLen * 8;
      if (neededBits <= dataCap * 8) return v;
    }
    throw new Error('URL/text is too long for QR versions 1-10.');
  }

  function buildDataCodewords(bytes, version, ecLevel) {
    const spec = RS_TABLE[ecLevel][version];
    const dataCap = spec[2] * spec[3] + spec[4] * spec[5];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    // Byte mode indicator 0100
    pushBits(0b0100, 4);
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);

    const totalBits = dataCap * 8;
    const termLen = Math.min(4, totalBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }

    const padBytes = [0xec, 0x11];
    let p = 0;
    while (codewords.length < dataCap) {
      codewords.push(padBytes[p % 2]);
      p++;
    }
    return codewords;
  }

  function interleaveBlocks(dataCodewords, version, ecLevel) {
    const [, ecPerBlock, g1Count, g1Data, g2Count, g2Data] = RS_TABLE[ecLevel][version];
    const blocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i++) {
      const slice = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      blocks.push(slice);
      ecBlocks.push(Array.from(rsComputeEC(slice, ecPerBlock)));
    }
    for (let i = 0; i < g2Count; i++) {
      const slice = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      blocks.push(slice);
      ecBlocks.push(Array.from(rsComputeEC(slice, ecPerBlock)));
    }

    const out = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let col = 0; col < maxDataLen; col++) {
      for (let b = 0; b < blocks.length; b++) {
        if (col < blocks[b].length) out.push(blocks[b][col]);
      }
    }
    for (let col = 0; col < ecPerBlock; col++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        out.push(ecBlocks[b][col]);
      }
    }
    return out;
  }

  function createMatrix(version) {
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunction = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = val ? 1 : 0;
        isFunction[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const on =
            r >= 0 &&
            r <= 6 &&
            c >= 0 &&
            c <= 6 &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setFunc(rr, cc, on);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const pos = ALIGN_POS[version];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const cr = pos[i];
        const cc = pos[j];
        if (isFunction[cr][cc]) continue;
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            const on = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
            setFunc(cr + r, cc + c, on);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const bit = i % 2 === 0 ? 1 : 0;
      if (!isFunction[6][i]) setFunc(6, i, bit);
      if (!isFunction[i][6]) setFunc(i, 6, bit);
    }

    // Dark module + reserve format areas
    setFunc(size - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (!isFunction[8][i]) setFunc(8, i, 0);
      if (!isFunction[i][8]) setFunc(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunction[8][size - 1 - i]) setFunc(8, size - 1 - i, 0);
      if (!isFunction[size - 1 - i][8]) setFunc(size - 1 - i, 8, 0);
    }

    // Version information (>= 7)
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (bits >> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    return { size, modules, isFunction };
  }

  function placeData(matrix, codewords) {
    const { size, modules, isFunction } = matrix;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (isFunction[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          modules[r][c] = bit;
        }
      }
      upward = !upward;
    }
  }

  function applyMaskAndFormat(matrix, mask, ecLevel) {
    const { size, modules, isFunction } = matrix;
    const out = modules.map((row) => Int8Array.from(row));

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (isFunction[r][c]) continue;
        let invert = false;
        switch (mask) {
          case 0: invert = (r + c) % 2 === 0; break;
          case 1: invert = r % 2 === 0; break;
          case 2: invert = c % 3 === 0; break;
          case 3: invert = (r + c) % 3 === 0; break;
          case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
          case 5: invert = ((r * c) % 2) + ((r * c) % 3) === 0; break;
          case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        }
        if (invert) out[r][c] ^= 1;
      }
    }

    // Format info BCH(15, 5)
    const data = (EC_LEVEL_BITS[ecLevel] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    const fmt = ((data << 10) | rem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) out[8][i] = (fmt >> i) & 1;
    out[8][7] = (fmt >> 6) & 1;
    out[8][8] = (fmt >> 7) & 1;
    out[7][8] = (fmt >> 8) & 1;
    for (let i = 9; i < 15; i++) out[14 - i][8] = (fmt >> i) & 1;

    for (let i = 0; i < 8; i++) out[8][size - 1 - i] = (fmt >> i) & 1;
    for (let i = 8; i < 15; i++) out[size - 15 + i][8] = (fmt >> i) & 1;

    return out;
  }

  function penaltyScore(grid) {
    const n = grid.length;
    let score = 0;

    // 1. Run lengths in rows and cols
    for (let r = 0; r < n; r++) {
      let runColor = grid[r][0], runLen = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === runColor) runLen++;
        else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = grid[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < n; c++) {
      let runColor = grid[0][c], runLen = 1;
      for (let r = 1; r < n; r++) {
        if (grid[r][c] === runColor) runLen++;
        else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = grid[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }

    // 2. 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    // 3. Finder-like pattern 1011101 + 0000
    const checkSeq = (arr) => {
      for (let i = 0; i <= arr.length - 11; i++) {
        const p1 = arr[i] === 1 && arr[i+1] === 0 && arr[i+2] === 1 && arr[i+3] === 1 && arr[i+4] === 1 && arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 0 && arr[i+8] === 0 && arr[i+9] === 0 && arr[i+10] === 0;
        const p2 = arr[i] === 0 && arr[i+1] === 0 && arr[i+2] === 0 && arr[i+3] === 0 && arr[i+4] === 1 && arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 1 && arr[i+8] === 1 && arr[i+9] === 0 && arr[i+10] === 1;
        if (p1 || p2) score += 40;
      }
    };
    for (let r = 0; r < n; r++) checkSeq(grid[r]);
    for (let c = 0; c < n; c++) {
      const col = new Int8Array(n);
      for (let r = 0; r < n; r++) col[r] = grid[r][c];
      checkSeq(col);
    }

    // 4. Dark ratio
    let dark = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c]) dark++;
    const pct = (dark * 100) / (n * n);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;

    return score;
  }

  function generateQR(text, ecLevel = 'M') {
    const bytes = encodeUtf8(text);
    const version = pickVersion(bytes.length, ecLevel);
    const data = buildDataCodewords(bytes, version, ecLevel);
    const interleaved = interleaveBlocks(data, version, ecLevel);
    const matrix = createMatrix(version);
    placeData(matrix, interleaved);

    let bestMask = 0;
    let bestGrid = null;
    let bestScore = Infinity;

    for (let m = 0; m < 8; m++) {
      const candidate = applyMaskAndFormat(matrix, m, ecLevel);
      const score = penaltyScore(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestMask = m;
        bestGrid = candidate;
      }
    }

    return {
      version,
      ecLevel,
      mask: bestMask,
      size: bestGrid.length,
      modules: bestGrid
    };
  }

  function toSVG(qr, options = {}) {
    const quiet = options.quietZone ?? 4;
    const fg = options.fgColor || '#231710';
    const bg = options.bgColor || '#ffffff';
    const total = qr.size + quiet * 2;
    let rects = '';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><g fill="${fg}">${rects}</g></svg>`;
  }

  global.GauQR = { generateQR, toSVG };
})(typeof window !== 'undefined' ? window : globalThis);
