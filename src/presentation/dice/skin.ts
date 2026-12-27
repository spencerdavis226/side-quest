import { CanvasTexture, LinearEncoding } from "three";
import type { DiceColors } from "./palette";

export interface DiceFinishProfile {
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
}

const FINISH_BY_TABLE: Readonly<Record<string, DiceFinishProfile>> = {
  tavern: { roughness: 0.34, metalness: 0.14, clearcoat: 0.65, clearcoatRoughness: 0.24, envMapIntensity: 0.85 },
  cabin: { roughness: 0.38, metalness: 0.12, clearcoat: 0.52, clearcoatRoughness: 0.3, envMapIntensity: 0.8 },
  speakeasy: { roughness: 0.24, metalness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.16, envMapIntensity: 0.95 },
  vip: { roughness: 0.2, metalness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.14, envMapIntensity: 1.0 },
  winter: { roughness: 0.18, metalness: 0.18, clearcoat: 0.95, clearcoatRoughness: 0.1, envMapIntensity: 1.05 },
  observatory: { roughness: 0.22, metalness: 0.25, clearcoat: 0.88, clearcoatRoughness: 0.15, envMapIntensity: 1.0 },
  "arcane-sanctum": { roughness: 0.26, metalness: 0.24, clearcoat: 0.82, clearcoatRoughness: 0.18, envMapIntensity: 0.95 },
  "gilded-crusade": { roughness: 0.28, metalness: 0.3, clearcoat: 0.78, clearcoatRoughness: 0.2, envMapIntensity: 0.95 },
  "championship-gold": { roughness: 0.24, metalness: 0.34, clearcoat: 0.86, clearcoatRoughness: 0.15, envMapIntensity: 1.0 },
  "shadow-syndicate": { roughness: 0.3, metalness: 0.42, clearcoat: 0.72, clearcoatRoughness: 0.22, envMapIntensity: 0.95 },
};

/** Resolve PBR body finish for the currently active tabletop theme. */
export function resolveDiceFinish(table?: string | null): DiceFinishProfile {
  const key =
    table ??
    (typeof document !== "undefined"
      ? document.documentElement.dataset.table
      : undefined);
  return (key && FINISH_BY_TABLE[key]) || FINISH_BY_TABLE.tavern;
}

/** Bake a tangent-space normal map from a grayscale height canvas. */
function bakeNormalCanvas(height: HTMLCanvasElement, strength = 2.4) {
  const size = height.width;
  const src = height.getContext("2d")!.getImageData(0, 0, size, size).data;
  const out = document.createElement("canvas");
  out.width = out.height = size;
  const g = out.getContext("2d")!;
  const img = g.createImageData(size, size);
  const h = (x: number, y: number) =>
    src[
      (Math.min(size - 1, Math.max(0, y)) * size +
        Math.min(size - 1, Math.max(0, x))) *
        4
    ] / 255;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength;
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return out;
}

const D6_PIPS: Record<number, number[][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

/** Locally painted PBR enamel & metallic inlay, with exact readable face
 * markings and baked engraved normal + metalness maps (`palette.ts`). */
export function installDiceSkin(factory: any, colors: DiceColors) {
  const chamfer = factory.chamfer_geom.bind(factory);
  factory.chamfer_geom = (vertices: unknown, faces: unknown) =>
    chamfer(vertices, faces, 0.92);
  const original = factory.createTextMaterial.bind(factory);
  factory.createTextMaterial = (...args: any[]) => {
    const texture = original(...args);
    if (!texture || texture.ronPainted) return texture;
    texture.ronPainted = true;
    const [preset, labels, index] = args;
    const value = Number(labels[index]);
    const canvas = texture.composite.image as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    const size = canvas.width;
    const face = index > 0 && Number.isFinite(value) && value > 0;

    // Companion height (for normal engraving) and metalness canvases.
    const mapSize = Math.min(256, size);
    const heightCanvas = document.createElement("canvas");
    heightCanvas.width = heightCanvas.height = mapSize;
    const hCtx = heightCanvas.getContext("2d")!;
    hCtx.fillStyle = "#d8d8d8";
    hCtx.fillRect(0, 0, mapSize, mapSize);
    hCtx.save();
    hCtx.setTransform(mapSize, 0, 0, mapSize, 0, 0);

    const metalCanvas = document.createElement("canvas");
    metalCanvas.width = metalCanvas.height = mapSize;
    const mCtx = metalCanvas.getContext("2d")!;
    // Bevel face (index 0) is full metal; numbered faces use enamel body with metallic inlay.
    mCtx.fillStyle = face ? "#262626" : "#e8e8e8";
    mCtx.fillRect(0, 0, mapSize, mapSize);
    mCtx.save();
    mCtx.setTransform(mapSize, 0, 0, mapSize, 0, 0);

    ctx.save();
    ctx.setTransform(size, 0, 0, size, 0, 0);
    const glaze = ctx.createLinearGradient(0, 0, 1, 1);
    glaze.addColorStop(0, face ? colors.body[0] : colors.metal[0]);
    glaze.addColorStop(0.45, face ? colors.body[1] : colors.metal[1]);
    glaze.addColorStop(1, face ? colors.body[2] : colors.metal[2]);
    ctx.fillStyle = glaze;
    ctx.fillRect(0, 0, 1, 1);
    // Fine fixed grain stays consistent across launches and never samples game randomness.
    for (let i = 0; i < 1600; i++) {
      const x = ((i * 73) % 997) / 997,
        y = ((i * 193) % 991) / 991;
      ctx.fillStyle = i % 2 ? "rgba(249,225,170,.065)" : "rgba(0,14,19,.10)";
      ctx.fillRect(x, y, 0.002, 0.002);
    }

    if (face) {
      ctx.strokeStyle = colors.trim;
      ctx.lineWidth = 0.008;
      if (preset.shape === "d6") {
        ctx.beginPath();
        ctx.roundRect(0.205, 0.205, 0.59, 0.59, 0.045);
        ctx.stroke();
        ctx.strokeStyle = colors.ring;
        ctx.lineWidth = 0.003;
        ctx.beginPath();
        ctx.roundRect(0.218, 0.218, 0.564, 0.564, 0.036);
        ctx.stroke();

        // Recessed trim border + metallic highlight on companion maps.
        hCtx.strokeStyle = "#707070";
        hCtx.lineWidth = 0.012;
        hCtx.beginPath();
        hCtx.roundRect(0.205, 0.205, 0.59, 0.59, 0.045);
        hCtx.stroke();
        mCtx.strokeStyle = "#e0e0e0";
        mCtx.lineWidth = 0.014;
        mCtx.beginPath();
        mCtx.roundRect(0.205, 0.205, 0.59, 0.59, 0.045);
        mCtx.stroke();

        for (const [x, y] of D6_PIPS[value] ?? []) {
          const px = 0.5 + x * 0.205,
            py = 0.5 + y * 0.205;
          ctx.fillStyle = colors.deep;
          ctx.beginPath();
          ctx.arc(px, py, 0.07, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = colors.trim;
          ctx.beginPath();
          ctx.arc(px, py + 0.003, 0.058, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = colors.ink;
          ctx.beginPath();
          ctx.arc(px, py - 0.006, 0.047, 0, Math.PI * 2);
          ctx.fill();

          // Recessed dimple in height map + metallic pip rim.
          const grad = hCtx.createRadialGradient(px, py, 0.01, px, py, 0.075);
          grad.addColorStop(0, "#383838");
          grad.addColorStop(1, "#d8d8d8");
          hCtx.fillStyle = grad;
          hCtx.beginPath();
          hCtx.arc(px, py, 0.075, 0, Math.PI * 2);
          hCtx.fill();

          mCtx.fillStyle = "#ececec";
          mCtx.beginPath();
          mCtx.arc(px, py, 0.06, 0, Math.PI * 2);
          mCtx.fill();
        }
      } else {
        const traceTriangle = (g: CanvasRenderingContext2D) => {
          g.beginPath();
          for (let corner = 0; corner < 3; corner++) {
            const angle = -Math.PI / 8 + (corner * Math.PI * 2) / 3;
            const x = 0.5 + Math.cos(angle) * 0.49,
              y = 0.5 - Math.sin(angle) * 0.49;
            if (corner === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.closePath();
        };
        traceTriangle(ctx);
        ctx.stroke();
        hCtx.strokeStyle = "#767676";
        hCtx.lineWidth = 0.012;
        traceTriangle(hCtx);
        hCtx.stroke();
        mCtx.strokeStyle = "#e4e4e4";
        mCtx.lineWidth = 0.014;
        traceTriangle(mCtx);
        mCtx.stroke();

        // Match the upstream d20 label rotation; the surrounding bronze bevel
        // supplies the triangular edge, leaving a generous numerical safe area.
        const drawNumeral = (
          g: CanvasRenderingContext2D,
          fill: string,
          shadow?: string,
        ) => {
          g.save();
          g.translate(0.5, 0.5);
          g.rotate((-7.5 * Math.PI) / 180);
          g.font = '700 .34px "Source Serif 4 Title"';
          const label = String(value);
          g.textAlign = "left";
          g.textBaseline = "alphabetic";
          const metrics = g.measureText(label);
          const inkX =
            (metrics.actualBoundingBoxRight - metrics.actualBoundingBoxLeft) /
            2;
          const inkY =
            (metrics.actualBoundingBoxAscent -
              metrics.actualBoundingBoxDescent) /
            2;
          if (shadow) {
            g.fillStyle = shadow;
            g.fillText(label, -inkX + 0.003, inkY + 0.024);
          }
          g.fillStyle = fill;
          g.fillText(label, -inkX, inkY);
          if (value === 6 || value === 9) {
            g.fillStyle = shadow ? colors.trim : fill;
            g.fillRect(-0.045, 0.2, 0.09, 0.012);
          }
          g.restore();
        };
        drawNumeral(ctx, colors.ink, colors.shade);
        drawNumeral(hCtx, "#484848");
        drawNumeral(mCtx, "#f0f0f0");
      }
    }
    ctx.restore();
    hCtx.restore();
    mCtx.restore();
    texture.composite.needsUpdate = true;

    const pbrNormal = new CanvasTexture(bakeNormalCanvas(heightCanvas, 2.2));
    pbrNormal.encoding = LinearEncoding;
    const pbrMetal = new CanvasTexture(metalCanvas);
    pbrMetal.encoding = LinearEncoding;
    texture.pbrNormal = pbrNormal;
    texture.pbrMetal = pbrMetal;
    return texture;
  };
}
