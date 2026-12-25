/**
 * Reusable Multi-Layer Painterly Card Back & Matching Front Studio (`scripts/art-synth/`).
 *
 * Shared by M2 (Seasonal Themes), M3 (Quest Themes), and M4 (League Themes):
 *   - Synthesizes aspect-native portrait (768x1152) & 3:2 landscape (960x640)
 *     card backs with exact medallion centering at (384, 576) and (480, 320).
 *   - Builds geometry-locked matching card fronts preserving untouched #f4dfb4
 *     parchment inside ART_DIRECTION.md safe zones.
 */
import sharp from "sharp";
import type { SynthContext } from "./browser";
import { savePngBase64AsWebp, saveBufferAsWebp } from "./browser";
import { GLSL_NOISE_LIB, QUAD_VERTEX_SHADER } from "./glsl";

export interface CardBackStyle {
  id: string;
  seed: number;
  /** Wood / outer frame rail colors (RGB 0..1) */
  woodDark: [number, number, number];
  woodLight: [number, number, number];
  /** Leather / field colors (RGB 0..1) */
  leatherDark: [number, number, number];
  leatherLight: [number, number, number];
  /** Hammered metal bezel & bracket colors */
  metalHi: string;
  metalMid: string;
  metalLo: string;
  /** Optional jewel / enamel accent color */
  accentHex: string;
  /** Medallion emblem kind (or custom Canvas2D function body string evaluated in page) */
  ornamentScript: string;
}

const CARD_BACK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_seed;
uniform vec3 u_woodDark;
uniform vec3 u_woodLight;
uniform vec3 u_leatherDark;
uniform vec3 u_leatherLight;
uniform float u_bezelR;

${GLSL_NOISE_LIB}

float frameSdf(vec2 px, float inset) {
  vec2 d = abs(px - u_res * 0.5) - (u_res * 0.5 - vec2(inset));
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float evalCardHeight(vec2 px, out float isWood, out float isMedallion) {
  float railW = min(u_res.x, u_res.y) * 0.072;
  float innerSdf = frameSdf(px, railW);
  isWood = smoothstep(-3.0, 3.0, innerSdf);

  vec2 c = u_res * 0.5;
  float dist = length(px - c);
  isMedallion = 1.0 - smoothstep(u_bezelR - 2.0, u_bezelR + 2.0, dist);

  // Wood grain rotated along rail direction
  vec2 wp = abs(px.x - c.x) / u_res.x > abs(px.y - c.y) / u_res.y
    ? vec2(px.y, px.x)
    : px;
  float s = 0.0, k = 0.0;
  float woodH = woodPattern(wp, 48.0, u_seed, s, k);

  // Voronoi pebbled leather relief
  vec2 vor = voronoi(px * 0.145 + u_seed * 2.1);
  float pebble = smoothstep(0.0, 0.52, vor.y) * (0.75 + 0.25 * fbm(px * 0.03 + u_seed));
  float microGrain = vnoise(px * 0.45) * 0.15;
  float leatherH = clamp(pebble * 0.72 + microGrain + 0.15 * fbm(px * 0.015), 0.0, 1.0);

  // Hammered bronze/metal interior recess
  vec2 ham = voronoi(px * 0.092 - u_seed * 4.3);
  float hammered = smoothstep(0.04, 0.48, ham.y) * 0.45 + 0.35 * (1.0 - ham.x);

  // Bevel groove along inner edge of wood rail
  float groove = exp(-pow(innerSdf / 5.0, 2.0)) * 0.4;

  float h = mix(leatherH, woodH, isWood);
  h = mix(h, hammered * 0.75, isMedallion);
  return h - groove;
}

void main() {
  vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
  float w0, m0, wx, mx, wy, my;
  float h = evalCardHeight(px, w0, m0);
  float hx = evalCardHeight(px + vec2(1.4, 0.0), wx, mx);
  float hy = evalCardHeight(px + vec2(0.0, 1.4), wy, my);

  vec3 n = normalize(vec3((h - hx) * 4.5, (h - hy) * 4.5, 1.0));
  vec3 lightDir = normalize(vec3(-0.38, -0.58, 0.72));
  vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));

  float diff = clamp(dot(n, lightDir), 0.0, 1.0);
  float spec = pow(max(dot(n, halfVec), 0.0), mix(18.0, 36.0, m0)) * mix(0.08, 0.28, m0);

  vec3 woodCol = mix(u_woodDark, u_woodLight, clamp(h * 0.9, 0.0, 1.0));
  vec3 leatherCol = mix(u_leatherDark, u_leatherLight, clamp(h * 0.85, 0.0, 1.0));
  vec3 medCol = mix(u_woodDark * 0.85, u_woodLight * 1.15, clamp(h * 0.95, 0.0, 1.0));

  vec3 base = mix(leatherCol, woodCol, w0);
  base = mix(base, medCol, m0);

  // Subtle upper-left candlelight + inner shadow vignette
  vec2 nc = (v_uv - 0.5) * 2.0;
  float topLight = clamp(1.0 - (nc.y * 0.5 + 0.5) * 0.22 - (nc.x * 0.5 + 0.5) * 0.08, 0.72, 1.08);
  float innerVig = 1.0 - smoothstep(0.6, 1.35, length(nc)) * 0.28;

  vec3 col = base * (0.58 + 0.58 * diff) * topLight * innerVig + vec3(spec);
  float dither = (hash21(px) - 0.5) / 255.0;
  outColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
}`;

/**
 * Synthesizes a portrait (768x1152) or landscape (960x640) card back with
 * exact medallion centering at (W/2, H/2) via WebGL2 + Canvas2D layers.
 */
export async function renderCardBack(
  ctx: SynthContext,
  style: CardBackStyle,
  width: number,
  height: number,
  outPath: string,
  quality = 80,
): Promise<number> {
  const minDim = Math.min(width, height);
  const bezelR = minDim === 768 ? 222 : 178;

  const base64Png = await ctx.page.evaluate(
    async ({ w, h, bR, vert, fragSrc, st }) => {
      const glCanvas = document.createElement("canvas");
      glCanvas.width = w;
      glCanvas.height = h;
      const gl = glCanvas.getContext("webgl2", { preserveDrawingBuffer: true });
      if (!gl) throw new Error("WebGL2 unavailable");

      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(sh) || "Shader compile error");
        }
        return sh;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || "Program link error");
      }
      gl.useProgram(prog);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const loc = gl.getAttribLocation(prog, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(gl.getUniformLocation(prog, "u_res"), w, h);
      gl.uniform1f(gl.getUniformLocation(prog, "u_seed"), st.seed);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_woodDark"), st.woodDark);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_woodLight"), st.woodLight);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_leatherDark"), st.leatherDark);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_leatherLight"), st.leatherLight);
      gl.uniform1f(gl.getUniformLocation(prog, "u_bezelR"), bR);

      gl.viewport(0, 0, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.finish();

      const out = document.createElement("canvas");
      out.width = w;
      out.height = h;
      const c = out.getContext("2d")!;
      c.drawImage(glCanvas, 0, 0);

      const cx = w / 2;
      const cy = h / 2;
      const minD = Math.min(w, h);
      const railW = minD * 0.072;

      const metalGrad = (x0: number, y0: number, x1: number, y1: number) => {
        const g = c.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, st.metalHi);
        g.addColorStop(0.5, st.metalMid);
        g.addColorStop(1, st.metalLo);
        return g;
      };

      const drawRivet = (rx: number, ry: number, rr: number) => {
        c.save();
        c.shadowColor = "rgba(0,0,0,0.75)";
        c.shadowBlur = rr * 0.85;
        c.shadowOffsetX = rr * 0.25;
        c.shadowOffsetY = rr * 0.35;
        const rg = c.createRadialGradient(
          rx - rr * 0.32,
          ry - rr * 0.32,
          rr * 0.08,
          rx,
          ry,
          rr,
        );
        rg.addColorStop(0, "#fff5db");
        rg.addColorStop(0.3, st.metalHi);
        rg.addColorStop(0.75, st.metalMid);
        rg.addColorStop(1, st.metalLo);
        c.fillStyle = rg;
        c.beginPath();
        c.arc(rx, ry, rr, 0, Math.PI * 2);
        c.fill();
        c.restore();
      };

      // 1. Standard 4 corner brackets + top/bottom/side studs matching Side Quest geometry
      const bracketSpan = minD * 0.165;
      for (let i = 0; i < 4; i++) {
        c.save();
        if (i === 1) {
          c.translate(w, 0);
          c.scale(-1, 1);
        } else if (i === 2) {
          c.translate(0, h);
          c.scale(1, -1);
        } else if (i === 3) {
          c.translate(w, h);
          c.scale(-1, -1);
        }
        c.shadowColor = "rgba(0,0,0,0.78)";
        c.shadowBlur = 10;
        c.shadowOffsetX = 2;
        c.shadowOffsetY = 3;
        c.fillStyle = metalGrad(0, 0, bracketSpan, bracketSpan);
        c.beginPath();
        c.moveTo(railW * 0.18, railW * 0.18);
        c.lineTo(bracketSpan, railW * 0.18);
        c.lineTo(bracketSpan * 0.82, railW * 0.96);
        c.lineTo(railW * 0.96, railW * 0.96);
        c.lineTo(railW * 0.96, bracketSpan * 0.82);
        c.lineTo(railW * 0.18, bracketSpan);
        c.closePath();
        c.fill();
        c.strokeStyle = "rgba(255,244,214,0.4)";
        c.lineWidth = 1.5;
        c.stroke();
        c.restore();

        const rPos = railW * 0.56;
        const rx = i === 1 || i === 3 ? w - rPos : rPos;
        const ry = i === 2 || i === 3 ? h - rPos : rPos;
        drawRivet(rx, ry, minD * 0.015);
      }

      // Top, bottom, left, right diamond studs
      for (const [sx, sy, rot] of [
        [cx, railW * 0.52, 0],
        [cx, h - railW * 0.52, 0],
        [railW * 0.52, cy, Math.PI / 2],
        [w - railW * 0.52, cy, Math.PI / 2],
      ]) {
        c.save();
        c.translate(sx, sy);
        c.rotate(rot);
        c.shadowColor = "rgba(0,0,0,0.75)";
        c.shadowBlur = 8;
        c.fillStyle = metalGrad(-36, -18, 36, 18);
        const sw = minD * 0.062;
        const sh = railW * 0.44;
        c.beginPath();
        c.moveTo(0, -sh);
        c.lineTo(sw, 0);
        c.lineTo(0, sh);
        c.lineTo(-sw, 0);
        c.closePath();
        c.fill();
        c.restore();
        drawRivet(sx, sy, minD * 0.014);
      }

      // 2. Outer drop shadow + hammered circular medallion bezel centered at (W/2, H/2)
      const ringThickness = minD * 0.036;
      const ringMidR = bR - ringThickness * 0.5;
      c.save();
      c.shadowColor = "rgba(0,0,0,0.85)";
      c.shadowBlur = 16;
      c.strokeStyle = metalGrad(cx - bR, cy - bR, cx + bR, cy + bR);
      c.lineWidth = ringThickness;
      c.beginPath();
      c.arc(cx, cy, ringMidR, 0, Math.PI * 2);
      c.stroke();

      // Inner & outer bevel specular highlights on bezel
      c.shadowBlur = 0;
      c.strokeStyle = "rgba(255,244,214,0.45)";
      c.lineWidth = 2.0;
      c.beginPath();
      c.arc(cx, cy, bR - 1.5, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.65)";
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(cx, cy, bR - ringThickness + 1.2, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      // 4 cardinal bezel rivets
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        drawRivet(
          cx + Math.cos(a) * ringMidR,
          cy + Math.sin(a) * ringMidR,
          minD * 0.015,
        );
      }

      // 3. Per-theme sculpted scrollwork + medallion emblem callback
      const fn = new Function(
        "c",
        "w",
        "h",
        "cx",
        "cy",
        "bezelR",
        "railW",
        "style",
        "metalGrad",
        "drawRivet",
        st.ornamentScript,
      );
      fn(c, w, h, cx, cy, bR, railW, st, metalGrad, drawRivet);

      return out.toDataURL("image/png");
    },
    {
      w: width,
      h: height,
      bR: bezelR,
      vert: QUAD_VERTEX_SHADER,
      fragSrc: CARD_BACK_FRAGMENT,
      st: style,
    },
  );

  return savePngBase64AsWebp(base64Png, width, height, outPath, quality);
}

/**
 * Generates a geometry-locked matching card front from any painted card back +
 * safe-zone template front (`ornate-teal-frame.webp` or `landscape/ornate-teal-frame.webp`).
 * Strictly preserves 100% untouched `#f4dfb4` parchment inside `.study-body`.
 */
export async function buildMatchingCardFrontFromBack(opts: {
  backPath: string;
  templatePath: string;
  outPath: string;
  width: number;
  height: number;
  leatherHex: string;
  metalHex: string;
  quality?: number;
}): Promise<number> {
  const { width: W, height: H } = opts;
  const [tplRaw, backRaw] = await Promise.all([
    sharp(opts.templatePath).resize(W, H, { fit: "fill" }).ensureAlpha().raw().toBuffer(),
    sharp(opts.backPath).resize(W, H, { fit: "fill" }).ensureAlpha().raw().toBuffer(),
  ]);

  const hexToRgb = (hex: string): [number, number, number] => {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [lR, lG, lB] = hexToRgb(opts.leatherHex);
  const [mR, mG, mB] = hexToRgb(opts.metalHex);

  // Flood-fill warm parchment interior from center
  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;
  const isParchment = (idx4: number) => {
    const r = tplRaw[idx4];
    const g = tplRaw[idx4 + 1];
    const b = tplRaw[idx4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum > 118 && r >= g - 4 && g >= b + 12 && r - b >= 22;
  };
  const seed = Math.round(H * 0.6) * W + Math.round(W * 0.5);
  visited[seed] = 1;
  queue[tail++] = seed;
  const minX = Math.round(W * 0.055);
  const maxX = W - 1 - minX;
  const minY = Math.round(H * 0.22);
  const maxY = H - 1 - Math.round(H * 0.045);

  while (head < tail) {
    const p = queue[head++];
    const x = p % W;
    const y = (p - x) / W;
    for (const [nx, ny] of [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]) {
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
      const np = ny * W + nx;
      if (!visited[np] && isParchment(np * 4)) {
        visited[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  const outBuf = Buffer.alloc(W * H * 4);
  const rimW = Math.round(Math.min(W, H) * 0.072);
  const bracketDist = Math.round(Math.min(W, H) * 0.24);
  const isPortrait = H > W;
  const titleMaxY = Math.round(H * (isPortrait ? 0.28 : 0.29));

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const i = p * 4;
      if (visited[p]) {
        outBuf[i] = tplRaw[i];
        outBuf[i + 1] = tplRaw[i + 1];
        outBuf[i + 2] = tplRaw[i + 2];
        outBuf[i + 3] = 255;
        continue;
      }

      const inRim = x < rimW || x >= W - rimW || y < rimW || y >= H - rimW;
      const dTL = x + y;
      const dTR = W - 1 - x + y;
      const dBL = x + (H - 1 - y);
      const dBR = W - 1 - x + (H - 1 - y);
      const inCorner =
        dTL < bracketDist ||
        dTR < bracketDist ||
        dBL < bracketDist ||
        dBR < bracketDist;

      if (inRim || inCorner) {
        outBuf[i] = backRaw[i];
        outBuf[i + 1] = backRaw[i + 1];
        outBuf[i + 2] = backRaw[i + 2];
        outBuf[i + 3] = 255;
        continue;
      }

      // Inner title leather recess & metal arch: preserve template relief luminance,
      // re-pigment leather vs metal cleanly
      const tr = tplRaw[i];
      const tg = tplRaw[i + 1];
      const tb = tplRaw[i + 2];
      const lum = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
      const isTeal = tg > tr + 8 && tb > tr + 6 && y < titleMaxY;
      if (isTeal) {
        const gain = lum / 0.22;
        outBuf[i] = Math.min(255, Math.round(lR * gain));
        outBuf[i + 1] = Math.min(255, Math.round(lG * gain));
        outBuf[i + 2] = Math.min(255, Math.round(lB * gain));
      } else {
        const gain = lum / 0.45;
        outBuf[i] = Math.min(255, Math.round((tr * 0.45 + mR * 0.55) * (0.65 + 0.35 * gain)));
        outBuf[i + 1] = Math.min(255, Math.round((tg * 0.45 + mG * 0.55) * (0.65 + 0.35 * gain)));
        outBuf[i + 2] = Math.min(255, Math.round((tb * 0.45 + mB * 0.55) * (0.65 + 0.35 * gain)));
      }
      outBuf[i + 3] = 255;
    }
  }

  const pngBuf = await sharp(outBuf, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toBuffer();
  return saveBufferAsWebp(pngBuf, W, H, opts.outPath, opts.quality ?? 80);
}
