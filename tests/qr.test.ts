import { describe, expect, it } from "vitest";
import { encodeQr } from "../src/app/qr";

describe("encodeQr (ISO/IEC 18004)", () => {
  it("encodes short URLs into Version 1 or 2 with exact finder, timing, and dark modules", () => {
    const qr = encodeQr("https://example.com");
    expect(qr).not.toBeNull();
    expect(qr!.size).toBe(17 + qr!.version * 4);
    expect(qr!.modules).toHaveLength(qr!.size * qr!.size);

    const at = (r: number, c: number) => qr!.modules[r * qr!.size + c];

    // Top-left, top-right, and bottom-left finder centers (3x3 solid dark).
    for (const [r0, c0] of [
      [0, 0],
      [0, qr!.size - 7],
      [qr!.size - 7, 0],
    ]) {
      expect(at(r0, c0)).toBe(true);
      expect(at(r0 + 3, c0 + 3)).toBe(true);
      expect(at(r0 + 1, c0 + 1)).toBe(false);
    }

    // Timing patterns alternate dark/light starting dark at index 8.
    for (let i = 8; i < qr!.size - 8; i++) {
      expect(at(6, i)).toBe(i % 2 === 0);
      expect(at(i, 6)).toBe(i % 2 === 0);
    }

    // Mandatory dark module at (4*version + 9, 8).
    expect(at(4 * qr!.version + 9, 8)).toBe(true);
  });

  it("handles larger compressed pack URLs (Version 7+ with version blocks)", () => {
    const url = `https://spencerdavis226.github.io/side-quest/#import=${"A".repeat(260)}`;
    const qr = encodeQr(url);
    expect(qr).not.toBeNull();
    expect(qr!.version).toBeGreaterThanOrEqual(7);
    expect(qr!.size).toBe(17 + qr!.version * 4);
  });

  it("returns null gracefully when payload exceeds Version 20 capacity", () => {
    expect(encodeQr("X".repeat(950))).toBeNull();
  });
});
