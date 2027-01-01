/**
 * Pins the painted tabletop background's card-landing well directly to the
 * rendered `.card-stage` center & scale so the background frames the actual
 * card across every phone, iPad, safe-area inset, and orientation.
 */

export interface CardPinInput {
  /** Viewport width in CSS pixels. */
  vw: number;
  /** Viewport height in CSS pixels. */
  vh: number;
  /** Measured `.card-stage` rect in viewport coordinates. */
  card: { left: number; top: number; width: number; height: number };
  /** True when the landscape 16:9 tabletop is active. */
  landscape: boolean;
}

export interface CardPinResult {
  /** Rendered background image width (px). */
  bgW: number;
  /** Rendered background image height (px). */
  bgH: number;
  /** Rendered background-position X (px, always <= 0). */
  bgX: number;
  /** Rendered background-position Y (px, always <= 0). */
  bgY: number;
}

/**
 * Normalized well geometry shared by all `scripts/tabletop-art.ts` blueprints:
 * - Portrait 9:16 (720x1280): card well x=17.5%..82.5% (w=0.65), y=22.7%..78.9% (h=0.5625, cy=0.508)
 * - Landscape 16:9 (1280x720): card well x=20%..80% (w=0.60), y=9%..91% (h=0.82, cy=0.50)
 */
export const PORTRAIT_WELL = {
  aspect: 9 / 16,
  cx: 0.5,
  cy: 0.495,
  w: 0.68,
  h: 0.55,
} as const;

export const LANDSCAPE_WELL = {
  aspect: 16 / 9,
  cx: 0.5,
  cy: 0.5,
  w: 0.6,
  h: 0.82,
} as const;

/**
 * Compute exact `background-size` and `background-position` (in px) so that:
 * 1. The painted card well's center lands on the actual card's center.
 * 2. The painted card well wraps the actual card with a subtle ~4% halo.
 * 3. The background always covers 100% of the viewport with zero exposed edges.
 */
export function computeTablePin({
  vw,
  vh,
  card,
  landscape,
}: CardPinInput): CardPinResult | null {
  if (vw <= 0 || vh <= 0 || card.width <= 0 || card.height <= 0) return null;

  const well = landscape ? LANDSCAPE_WELL : PORTRAIT_WELL;
  const cardCx = card.left + card.width / 2;
  const cardCy = card.top + card.height / 2;

  // Guard against degenerate off-screen rects during transitions.
  if (cardCx <= 0 || cardCx >= vw || cardCy <= 0 || cardCy >= vh) return null;

  // Desired scale so the painted well wraps the card with a subtle symmetric halo.
  const halo = 1.04;
  const desiredHFromW = (card.width * halo) / (well.w * well.aspect);
  const desiredHFromH = (card.height * halo) / well.h;
  const desiredH = Math.max(desiredHFromW, desiredHFromH);

  // Minimum scale that keeps the well centered on (cardCx, cardCy) while
  // guaranteeing full viewport coverage (bgX <= 0, bgX + bgW >= vw, bgY <= 0, bgY + bgH >= vh).
  const minHTop = cardCy / well.cy;
  const minHBot = (vh - cardCy) / (1 - well.cy);
  const minHLeft = cardCx / (well.cx * well.aspect);
  const minHRight = (vw - cardCx) / ((1 - well.cx) * well.aspect);
  const minCoverH = Math.max(minHTop, minHBot, minHLeft, minHRight);

  // Cap excessive zoom on extreme aspect ratios to avoid clipping outer props;
  // when capped, clamp position so the viewport stays 100% covered while staying
  // as close to card-centered as possible.
  const baseCoverH = Math.max(vh, vw / well.aspect);
  const maxBgH = baseCoverH * 1.28;
  const bgH = Math.min(maxBgH, Math.max(desiredH, minCoverH));
  const bgW = bgH * well.aspect;

  const rawX = cardCx - well.cx * bgW;
  const rawY = cardCy - well.cy * bgH;
  const bgX = Math.min(0, Math.max(vw - bgW, rawX));
  const bgY = Math.min(0, Math.max(vh - bgH, rawY));

  return { bgW, bgH, bgX, bgY };
}

export type CardRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export interface LiveTableGeometry {
  pin: CardPinResult;
  card: CardRect;
  vw: number;
  vh: number;
  landscape: boolean;
}

let liveGeometry: LiveTableGeometry | null = null;

/** Latest applied tabletop pin and measured card rect, or null outside Play. */
export function getLiveTableGeometry(): LiveTableGeometry | null {
  return liveGeometry;
}

/** Project normalized tabletop image coordinates (u, yTop from top-left) into
 * viewport CSS pixels, following the live pinned tabletop or cover fallback. */
export function projectTableUvToScreen(
  u: number,
  yTop: number,
  geom: LiveTableGeometry | null,
  vw: number,
  vh: number,
): { x: number; y: number } {
  if (geom) {
    return {
      x: geom.pin.bgX + u * geom.pin.bgW,
      y: geom.pin.bgY + yTop * geom.pin.bgH,
    };
  }
  const aspect = vw > vh * 1.2 ? 16 / 9 : 9 / 16;
  const bgH = Math.max(vh, vw / aspect);
  const bgW = bgH * aspect;
  const bgX = (vw - bgW) / 2;
  const bgY = (vh - bgH) / 2;
  return {
    x: bgX + u * bgW,
    y: bgY + yTop * bgH,
  };
}

/** Apply (or clear) the pinned tabletop CSS variables on `:root`. */
export function applyTablePin(
  pin: CardPinResult | null,
  meta?: { card: CardRect; vw: number; vh: number; landscape: boolean },
): void {
  const root = document.documentElement.style;
  if (!pin) {
    liveGeometry = null;
    root.removeProperty("--table-bg-pos");
    root.removeProperty("--table-bg-size");
    return;
  }
  if (meta) {
    liveGeometry = { pin, ...meta };
  }
  root.setProperty(
    "--table-bg-pos",
    `${pin.bgX.toFixed(1)}px ${pin.bgY.toFixed(1)}px`,
  );
  root.setProperty(
    "--table-bg-size",
    `${pin.bgW.toFixed(1)}px ${pin.bgH.toFixed(1)}px`,
  );
}
