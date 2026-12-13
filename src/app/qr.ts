// Zero-dependency ISO/IEC 18004 QR Code matrix encoder (Byte mode, Versions
// 1–20, Error Correction Level L, capacity up to 858 UTF-8 bytes).
// Used solely inside the lazy House Rules share modal to let players scan a
// custom deck offline with an iPhone/iPad camera.

export interface QrMatrix {
  version: number;
  size: number;
  /** Row-major boolean modules (`true` = dark). */
  modules: boolean[];
}

// [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] for Versions 1–20, ECL L.
const ECL_L: readonly [number, number, number, number, number][] = [
  [7, 1, 19, 0, 0], // V1
  [10, 1, 34, 0, 0], // V2
  [15, 1, 55, 0, 0], // V3
  [20, 1, 80, 0, 0], // V4
  [26, 1, 108, 0, 0], // V5
  [18, 2, 68, 0, 0], // V6
  [20, 2, 78, 0, 0], // V7
  [24, 2, 97, 0, 0], // V8
  [30, 2, 116, 0, 0], // V9
  [18, 2, 68, 2, 69], // V10
  [20, 4, 81, 0, 0], // V11
  [24, 2, 92, 2, 93], // V12
  [26, 4, 107, 0, 0], // V13
  [30, 3, 115, 1, 116], // V14
  [22, 5, 87, 1, 88], // V15
  [24, 5, 98, 1, 99], // V16
  [28, 1, 107, 5, 108], // V17
  [30, 5, 120, 1, 121], // V18
  [28, 3, 113, 4, 114], // V19
  [28, 3, 107, 5, 108], // V20
];

const ALIGNMENT: readonly (readonly number[])[] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
];

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d).
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}

const gfMul = (a: number, b: number) =>
  a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];

function rsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGenerator(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function formatBits(mask: number): number {
  // ECL L = 01
  const data = (0b01 << 3) | (mask & 7);
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function versionBits(version: number): number {
  let rem = version << 12;
  for (let i = 5; i >= 0; i--) {
    if (rem & (1 << (i + 12))) rem ^= 0x1f25 << i;
  }
  return (version << 12) | rem;
}

const MASK_FN: readonly ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function penalty(modules: boolean[], size: number): number {
  let score = 0;
  const at = (r: number, c: number) => modules[r * size + c];

  // Rule 1: 5+ same-color runs in rows & columns.
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (at(r, c) === at(r, c - 1)) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (at(r, c) === at(r - 1, c)) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }

  // Rule 2: 2x2 solid blocks.
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = at(r, c);
      if (v === at(r, c + 1) && v === at(r + 1, c) && v === at(r + 1, c + 1))
        score += 3;
    }
  }

  // Rule 4: dark module balance around 50%.
  let dark = 0;
  for (let i = 0; i < modules.length; i++) if (modules[i]) dark++;
  const pct = Math.abs((dark * 100) / modules.length - 50);
  score += Math.floor(pct / 5) * 10;
  return score;
}

/** Encode a UTF-8 string into an ISO/IEC 18004 QR matrix (ECL L). Returns
 * null if the string exceeds Version 20 capacity (858 bytes). */
export function encodeQr(text: string): QrMatrix | null {
  const bytes = new TextEncoder().encode(text);

  // Pick smallest version that fits Byte mode header + payload.
  let version = 0;
  for (let v = 1; v <= ECL_L.length; v++) {
    const [, g1b, g1d, g2b, g2d] = ECL_L[v - 1];
    const dataCap = g1b * g1d + g2b * g2d;
    const countBits = v <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + bytes.length * 8;
    if (neededBits <= dataCap * 8) {
      version = v;
      break;
    }
  }
  if (!version) return null;

  const [ecCount, g1b, g1d, g2b, g2d] = ECL_L[version - 1];
  const dataCap = g1b * g1d + g2b * g2d;

  // Build bit stream: Byte mode (0100), count, payload, terminator, pad bytes.
  const bits: number[] = [];
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) push(b, 8);
  const remBits = dataCap * 8 - bits.length;
  push(0, Math.min(4, remBits));
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(dataCap);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    data[i] = b;
  }
  for (let i = bits.length / 8, p = 0; i < dataCap; i++, p++) {
    data[i] = p % 2 === 0 ? 0xec : 0x11;
  }

  // Split into RS blocks & compute EC codewords.
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let i = 0; i < g1b; i++) {
    const slice = data.subarray(offset, offset + g1d);
    offset += g1d;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecCount));
  }
  for (let i = 0; i < g2b; i++) {
    const slice = data.subarray(offset, offset + g2d);
    offset += g2d;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecCount));
  }

  // Interleave data codewords, then EC codewords.
  const codewords: number[] = [];
  const maxData = Math.max(g1d, g2d);
  for (let i = 0; i < maxData; i++) {
    for (const blk of dataBlocks) if (i < blk.length) codewords.push(blk[i]);
  }
  for (let i = 0; i < ecCount; i++) {
    for (const blk of ecBlocks) codewords.push(blk[i]);
  }

  // Lay down fixed function patterns.
  const size = 17 + version * 4;
  const base = new Array<boolean>(size * size).fill(false);
  const func = new Array<boolean>(size * size).fill(false);
  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    base[r * size + c] = dark;
    func[r * size + c] = true;
  };

  // Finder patterns + 1-module white separator.
  const finder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        const inSep = dr < 0 || dr > 6 || dc < 0 || dc > 6;
        const dark =
          !inSep &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, dark);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  // Timing patterns.
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns.
  const centers = ALIGNMENT[version - 1];
  for (const r of centers) {
    for (const c of centers) {
      if (func[r * size + c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark =
            Math.max(Math.abs(dr), Math.abs(dc)) === 2 ||
            (dr === 0 && dc === 0);
          setFunc(r + dr, c + dc, dark);
        }
      }
    }
  }

  // Reserve format info strips + dark module.
  for (let i = 0; i < 9; i++) {
    if (!func[8 * size + i]) setFunc(8, i, false);
    if (!func[i * size + 8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(4 * version + 9, 8, true);

  // Version info blocks (v >= 7).
  if (version >= 7) {
    const vBits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setFunc(r, c, dark);
      setFunc(c, r, dark);
    }
  }

  // Zig-zag data bit placement.
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (func[r * size + c]) continue;
        let dark = false;
        if (bitIdx < totalBits) {
          dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
          bitIdx++;
        }
        base[r * size + c] = dark;
      }
    }
  }

  const writeFormat = (modules: boolean[], mask: number) => {
    const f = formatBits(mask);
    // Around top-left finder: bits 0..5 -> (8,0..5), bit 6 -> (8,7), bit 7 -> (8,8),
    // bit 8 -> (7,8), bits 9..14 -> (5..0, 8).
    const tl: [number, number][] = [
      [8, 0],
      [8, 1],
      [8, 2],
      [8, 3],
      [8, 4],
      [8, 5],
      [8, 7],
      [8, 8],
      [7, 8],
      [5, 8],
      [4, 8],
      [3, 8],
      [2, 8],
      [1, 8],
      [0, 8],
    ];
    for (let i = 0; i < 15; i++) {
      const dark = ((f >>> (14 - i)) & 1) === 1;
      modules[tl[i][0] * size + tl[i][1]] = dark;
    }
    // Split copy: bits 0..6 (MSB..bit8) -> (size-1..size-7, 8), bits 7..14 -> (8, size-8..size-1).
    for (let i = 0; i < 7; i++) {
      const dark = ((f >>> (14 - i)) & 1) === 1;
      modules[(size - 1 - i) * size + 8] = dark;
    }
    for (let i = 0; i < 8; i++) {
      const dark = ((f >>> (7 - i)) & 1) === 1;
      modules[8 * size + (size - 8 + i)] = dark;
    }
  };

  // Evaluate all 8 masks and keep the lowest-penalty pattern.
  let best = base;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.slice();
    const fn = MASK_FN[mask];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        if (!func[idx] && fn(r, c)) candidate[idx] = !candidate[idx];
      }
    }
    writeFormat(candidate, mask);
    const score = penalty(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return { version, size, modules: best };
}
