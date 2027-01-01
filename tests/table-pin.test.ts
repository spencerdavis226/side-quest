import { describe, expect, it } from "vitest";
import {
  applyTablePin,
  computeTablePin,
  getLiveTableGeometry,
  LANDSCAPE_WELL,
  PORTRAIT_WELL,
  projectTableUvToScreen,
} from "../src/presentation/table-pin";

describe("computeTablePin", () => {
  it("pins the portrait card well dead-center to an iPhone 15 Pro card with full viewport coverage", () => {
    const vw = 393;
    const vh = 852;
    const card = { left: 22.5, top: 211, width: 348, height: 522 };
    const pin = computeTablePin({ vw, vh, card, landscape: false });
    expect(pin).not.toBeNull();
    const { bgW, bgH, bgX, bgY } = pin!;

    // Exact 9:16 aspect ratio preserved
    expect(bgW / bgH).toBeCloseTo(PORTRAIT_WELL.aspect, 5);
    // Zero exposed edges
    expect(bgX).toBeLessThanOrEqual(0.01);
    expect(bgY).toBeLessThanOrEqual(0.01);
    expect(bgX + bgW).toBeGreaterThanOrEqual(vw - 0.01);
    expect(bgY + bgH).toBeGreaterThanOrEqual(vh - 0.01);
    // Painted well center aligns with actual card center
    const wellCx = bgX + PORTRAIT_WELL.cx * bgW;
    const wellCy = bgY + PORTRAIT_WELL.cy * bgH;
    expect(wellCx).toBeCloseTo(card.left + card.width / 2, 1);
    expect(wellCy).toBeCloseTo(card.top + card.height / 2, 1);
    // Painted well wraps the card cleanly
    expect(PORTRAIT_WELL.w * bgW).toBeGreaterThanOrEqual(card.width);
    expect(PORTRAIT_WELL.h * bgH).toBeGreaterThanOrEqual(card.height);
  });

  it("pins accurately on iPad portrait and landscape with asymmetric safe-area card shifts", () => {
    const cases = [
      {
        name: "iPad portrait",
        vw: 768,
        vh: 1024,
        card: { left: 145, top: 185, width: 478, height: 717 },
        landscape: false,
      },
      {
        name: "iPhone 15 Pro landscape with Dynamic Island left inset",
        vw: 852,
        vh: 393,
        card: { left: 196, top: 24, width: 518, height: 345 },
        landscape: true,
      },
      {
        name: "16:9 TV landscape",
        vw: 1280,
        vh: 720,
        card: { left: 268, top: 64, width: 744, height: 496 },
        landscape: true,
      },
    ];

    for (const c of cases) {
      const well = c.landscape ? LANDSCAPE_WELL : PORTRAIT_WELL;
      const pin = computeTablePin(c);
      expect(pin, c.name).not.toBeNull();
      const { bgW, bgH, bgX, bgY } = pin!;
      expect(bgW / bgH, c.name).toBeCloseTo(well.aspect, 5);
      expect(bgX, c.name).toBeLessThanOrEqual(0.01);
      expect(bgY, c.name).toBeLessThanOrEqual(0.01);
      expect(bgX + bgW, c.name).toBeGreaterThanOrEqual(c.vw - 0.01);
      expect(bgY + bgH, c.name).toBeGreaterThanOrEqual(c.vh - 0.01);
      const wellCx = bgX + well.cx * bgW;
      const wellCy = bgY + well.cy * bgH;
      expect(Math.abs(wellCx - (c.card.left + c.card.width / 2)), c.name).toBeLessThan(2);
      expect(Math.abs(wellCy - (c.card.top + c.card.height / 2)), c.name).toBeLessThan(2);
    }
  });

  it("returns null for degenerate dimensions", () => {
    expect(
      computeTablePin({
        vw: 0,
        vh: 852,
        card: { left: 10, top: 10, width: 200, height: 300 },
        landscape: false,
      }),
    ).toBeNull();
    expect(
      computeTablePin({
        vw: 393,
        vh: 852,
        card: { left: 10, top: 10, width: 0, height: 300 },
        landscape: false,
      }),
    ).toBeNull();
  });

  it("projects tabletop UV coordinates using live geometry or cover fallback and clears cleanly", () => {
    const fallbackPortrait = projectTableUvToScreen(0.5, 0.5, null, 390, 844);
    expect(fallbackPortrait.x).toBeCloseTo(195, 1);
    expect(fallbackPortrait.y).toBeCloseTo(422, 1);

    const fallbackLandscape = projectTableUvToScreen(0.1, 0.25, null, 1280, 720);
    expect(fallbackLandscape.x).toBeCloseTo(128, 1);
    expect(fallbackLandscape.y).toBeCloseTo(180, 1);

    const pin = { bgW: 500, bgH: 888, bgX: -50, bgY: -20 };
    const card = { left: 25, top: 180, width: 350, height: 525 };
    const geom = { pin, card, vw: 400, vh: 844, landscape: false };
    const pinnedPt = projectTableUvToScreen(0.2, 0.5, geom, 400, 844);
    expect(pinnedPt.x).toBeCloseTo(50, 1);
    expect(pinnedPt.y).toBeCloseTo(424, 1);

    const prevDoc = Object.getOwnPropertyDescriptor(globalThis, "document");
    const vars = new Map<string, string>();
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        documentElement: {
          style: {
            setProperty: (k: string, v: string) => vars.set(k, v),
            removeProperty: (k: string) => vars.delete(k),
          },
        },
      },
    });
    try {
      applyTablePin(pin, { card, vw: 400, vh: 844, landscape: false });
      expect(getLiveTableGeometry()).toEqual(geom);
      expect(vars.get("--table-bg-pos")).toBe("-50.0px -20.0px");
      applyTablePin(null);
      expect(getLiveTableGeometry()).toBeNull();
      expect(vars.has("--table-bg-pos")).toBe(false);
    } finally {
      if (prevDoc) Object.defineProperty(globalThis, "document", prevDoc);
      else delete (globalThis as Record<string, unknown>).document;
    }
  });
});
