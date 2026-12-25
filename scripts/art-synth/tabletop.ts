/**
 * Multi-layer painterly Tabletop Synthesizer (768x1152 Portrait + 1024x576 16:9 Landscape).
 *
 * Layer 1 (WebGL2): procedural height-fields, central-difference normal mapping,
 *   material textures (lacquered mahogany, veined marble, crushed velvet, hewn cedar
 *   planks, carved midnight slate), warm grazing rim lighting, and quiet dark center.
 * Layer 2 (Canvas2D): normal-mapped bevels, forged metal corner straps/rivets,
 *   inlaid filigree, pine sprigs, and celestial astrolabe rings along the periphery.
 */
import type { SynthContext } from "./browser";
import { savePngBase64AsWebp } from "./browser";
import { GLSL_NOISE_LIB, QUAD_VERTEX_SHADER } from "./glsl";

export type TabletopMaterialKind =
  | "speakeasy" // lacquered mahogany rail + oxblood crushed velvet center
  | "vip" // black-veined marble rim + royal amethyst crushed velvet center
  | "cabin" // hand-hewn lodge cedar timber planks
  | "observatory" // carved dark midnight-slate
  | "custom"; // parameterized velvet/wood/stone for M2-M4 themes

export type TabletopOrnamentKind =
  | "speakeasy-deco"
  | "vip-filigree"
  | "cabin-lodge"
  | "observatory-astrolabe"
  | "none";

export interface TabletopStyle {
  id: string;
  material: TabletopMaterialKind;
  ornament: TabletopOrnamentKind;
  seed: number;
  /** RGB 0..1 */
  centerBase: [number, number, number];
  /** RGB 0..1 */
  centerHighlight: [number, number, number];
  /** RGB 0..1 */
  railBase: [number, number, number];
  /** RGB 0..1 */
  railAccent: [number, number, number];
  /** RGB 0..1 */
  rimGlowColor: [number, number, number];
  rimGlowStrength: number;
  /** Metal hex colors for Layer 2 ornaments */
  metalHi: string;
  metalMid: string;
  metalLo: string;
  metalAccent?: string;
  /** Optional custom material type when material === "custom" */
  customBase?: "wood" | "velvet" | "slate" | "marble";
}

function buildTableFragmentShader(style: TabletopStyle): string {
  const matMode =
    style.material === "speakeasy"
      ? 0
      : style.material === "vip"
        ? 1
        : style.material === "cabin"
          ? 2
          : style.material === "observatory"
            ? 3
            : style.customBase === "wood"
              ? 2
              : style.customBase === "slate"
                ? 3
                : style.customBase === "marble"
                  ? 1
                  : 0;

  return `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_seed;
uniform vec3 u_centerBase;
uniform vec3 u_centerHi;
uniform vec3 u_railBase;
uniform vec3 u_railAccent;
uniform vec3 u_rimGlow;
uniform float u_rimStrength;

${GLSL_NOISE_LIB}

// Signed distance inside inner table well (negative inside well, positive on rail)
float railSdf(vec2 px) {
  float railW = min(u_res.x, u_res.y) * 0.088;
  vec2 d = abs(px - u_res * 0.5) - (u_res * 0.5 - vec2(railW));
  float cornerR = railW * 0.35;
  return length(max(d + cornerR, 0.0)) + min(max(d.x, d.y) + cornerR, 0.0) - cornerR;
}

float evalHeight(vec2 px, out float outVein, out float outSeam, out float outKnot) {
  outVein = 0.0;
  outSeam = 0.0;
  outKnot = 0.0;
  int mode = ${matMode};
  float wellSdf = railSdf(px);
  float isRail = smoothstep(-4.0, 4.0, wellSdf);

  if (mode == 0) {
    // Speakeasy: lacquered mahogany rail + crushed oxblood velvet felt
    float v = velvetHeight(px, u_seed);
    float s = 0.0, k = 0.0;
    // Rotate wood grain vertically along side rails, horizontally along top/bottom rails
    vec2 wp = abs(px.x - u_res.x * 0.5) / u_res.x > abs(px.y - u_res.y * 0.5) / u_res.y
      ? vec2(px.y, px.x)
      : px;
    float w = woodPattern(wp, 64.0, u_seed + 2.0, s, k);
    outSeam = s * isRail;
    outKnot = k * isRail;
    float bevel = exp(-pow(wellSdf / 6.0, 2.0)) * 0.25;
    return mix(v * 0.55, w * 0.85, isRail) + bevel;
  } else if (mode == 1) {
    // VIP: black-veined marble rim + crushed royal amethyst velvet
    float v = velvetHeight(px, u_seed);
    vec2 m = marblePattern(px, u_seed);
    outVein = m.y * isRail;
    float bevel = exp(-pow(wellSdf / 6.0, 2.0)) * 0.28;
    return mix(v * 0.55, m.x * 0.82, isRail) + bevel;
  } else if (mode == 2) {
    // Cabin: hand-hewn lodge cedar planks across entire tabletop
    float s = 0.0, k = 0.0;
    float plankH = u_res.x > u_res.y ? 112.0 : 128.0;
    float w = woodPattern(px, plankH, u_seed, s, k);
    float handHewn = (fbm(px * 0.015 + u_seed) - 0.5) * 0.14;
    outSeam = s;
    outKnot = k;
    return clamp(w + handHewn, 0.0, 1.0);
  } else {
    // Observatory: carved midnight-slate flagstones
    float s = 0.0;
    float st = slatePattern(px, u_seed, s);
    outSeam = s;
    return st;
  }
}

void main() {
  vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
  float v0, s0, k0, vx, sx, kx, vy, sy, ky;
  float h = evalHeight(px, v0, s0, k0);
  float hx = evalHeight(px + vec2(1.5, 0.0), vx, sx, kx);
  float hy = evalHeight(px + vec2(0.0, 1.5), vy, sy, ky);

  vec3 n = normalize(vec3((h - hx) * 4.2, (h - hy) * 4.2, 1.0));
  vec3 lightDir = normalize(vec3(-0.42, -0.58, 0.70));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + viewDir);

  float diff = clamp(dot(n, lightDir), 0.0, 1.0);
  int mode = ${matMode};
  float wellSdf = railSdf(px);
  float isRail = (mode == 0 || mode == 1) ? smoothstep(-3.0, 3.0, wellSdf) : 0.0;

  // Specular depends on material (lacquered/marble glossy vs matte velvet/slate)
  float shininess = mix(14.0, 48.0, isRail);
  float specPow = (mode == 2) ? 22.0 : (mode == 3 ? 18.0 : shininess);
  float spec = pow(max(dot(n, halfVec), 0.0), specPow) * mix(0.06, 0.24, isRail);

  // Painterly color mixing
  float brush = fbm(px * 0.008 + u_seed * 3.7);
  vec3 innerCol = mix(u_centerBase, u_centerHi, clamp(h * 0.65 + brush * 0.45, 0.0, 1.0));
  vec3 railCol = mix(u_railBase, u_railAccent, clamp(h * 0.75 + v0 * 0.85, 0.0, 1.0));
  if (mode == 1) {
    // Gold/quartz mineral flecks in VIP marble veins
    railCol = mix(railCol, u_railAccent * 1.45, pow(v0, 1.6) * 0.75);
  }
  if (mode == 2) {
    // Cedar knot warmth & plank seam darkening
    innerCol = mix(innerCol, u_railBase, clamp(k0 * 0.7 + brush * 0.25, 0.0, 1.0));
    innerCol *= (1.0 - s0 * 0.65);
  } else if (mode == 3) {
    innerCol *= (1.0 - s0 * 0.58);
  } else {
    railCol *= (1.0 - s0 * 0.55);
  }

  vec3 base = mix(innerCol, railCol, isRail);
  vec3 lit = base * (0.64 + 0.52 * diff) + vec3(spec) * (0.55 + 0.45 * u_rimGlow);

  // Grazing warm edge lighting around perimeter & inner bevel lip
  vec2 normCentered = (v_uv - 0.5) * 2.0;
  float edgeDist = length(normCentered * vec2(1.0, u_res.y > u_res.x ? 0.92 : 1.05));
  float outerRim = smoothstep(0.45, 1.15, edgeDist);
  float innerBevelGlow = (mode == 0 || mode == 1)
    ? exp(-pow((wellSdf + 2.0) / 14.0, 2.0)) * 0.55
    : 0.0;

  // For Cabin & Observatory, warm edge grazing along left/right/corners
  float perimeterGrazing = smoothstep(0.55, 1.18, max(abs(normCentered.x), abs(normCentered.y)));
  lit += u_rimGlow * (outerRim * 0.35 + perimeterGrazing * 0.55 + innerBevelGlow) * u_rimStrength;

  // Quiet dark center for crisp 5-foot card reading contrast (wider smooth falloff)
  float centerQuiet = 1.0 - smoothstep(0.05, 1.08, length(normCentered * vec2(1.02, 0.92)));
  lit *= mix(1.0, 0.44, centerQuiet * 0.85);

  // Soft outer corner vignette so tabletop edges frame the card cleanly
  float cornerVig = smoothstep(0.75, 1.42, length(normCentered));
  lit *= mix(1.0, 0.56, cornerVig);

  // Subtle tactile micro-dither to prevent 8-bit gradient banding
  float dither = (hash21(px) - 0.5) / 255.0;
  outColor = vec4(clamp(lit + dither, 0.0, 1.0), 1.0);
}`;
}

export async function renderTabletop(
  ctx: SynthContext,
  style: TabletopStyle,
  width: number,
  height: number,
  outPath: string,
  quality = 78,
): Promise<number> {
  const frag = buildTableFragmentShader(style);
  const base64Png = await ctx.page.evaluate(
    async ({ w, h, vert, fragSrc, st }) => {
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
      gl.uniform3fv(gl.getUniformLocation(prog, "u_centerBase"), st.centerBase);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_centerHi"), st.centerHighlight);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_railBase"), st.railBase);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_railAccent"), st.railAccent);
      gl.uniform3fv(gl.getUniformLocation(prog, "u_rimGlow"), st.rimGlowColor);
      gl.uniform1f(gl.getUniformLocation(prog, "u_rimStrength"), st.rimGlowStrength);

      gl.viewport(0, 0, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.finish();

      // Layer 2: Canvas2D compositing for normal-mapped metal inlays, straps, rivets & rim ornaments
      const out = document.createElement("canvas");
      out.width = w;
      out.height = h;
      const c = out.getContext("2d")!;
      c.drawImage(glCanvas, 0, 0);

      const minDim = Math.min(w, h);
      const railW = minDim * 0.088;
      const cornerR = railW * 0.35;

      const metalGrad = (x0: number, y0: number, x1: number, y1: number) => {
        const g = c.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, st.metalHi);
        g.addColorStop(0.5, st.metalMid);
        g.addColorStop(1, st.metalLo);
        return g;
      };

      const drawRivet = (rx: number, ry: number, rr: number) => {
        c.save();
        c.shadowColor = "rgba(0,0,0,0.65)";
        c.shadowBlur = rr * 0.9;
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
        rg.addColorStop(0, "#fff2cf");
        rg.addColorStop(0.28, st.metalHi);
        rg.addColorStop(0.75, st.metalMid);
        rg.addColorStop(1, st.metalLo);
        c.fillStyle = rg;
        c.beginPath();
        c.arc(rx, ry, rr, 0, Math.PI * 2);
        c.fill();
        c.restore();
      };

      const drawCornerTransform = (
        cornerIdx: number,
        drawFn: () => void,
      ) => {
        c.save();
        if (cornerIdx === 0) {
          // top-left
        } else if (cornerIdx === 1) {
          c.translate(w, 0);
          c.scale(-1, 1);
        } else if (cornerIdx === 2) {
          c.translate(0, h);
          c.scale(1, -1);
        } else {
          c.translate(w, h);
          c.scale(-1, -1);
        }
        drawFn();
        c.restore();
      };

      // Inner rail molding stroke helper
      const traceWellPath = (inset: number, rOff = 0) => {
        const x = inset;
        const y = inset;
        const rw = w - inset * 2;
        const rh = h - inset * 2;
        const r = Math.max(4, cornerR + rOff);
        c.beginPath();
        c.moveTo(x + r, y);
        c.lineTo(x + rw - r, y);
        c.quadraticCurveTo(x + rw, y, x + rw, y + r);
        c.lineTo(x + rw, y + rh - r);
        c.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
        c.lineTo(x + r, y + rh);
        c.quadraticCurveTo(x, y + rh, x, y + rh - r);
        c.lineTo(x, y + r);
        c.quadraticCurveTo(x, y, x + r, y);
        c.closePath();
      };

      if (st.ornament === "speakeasy-deco") {
        // Carved rail drop shadow + double brass pinstripe + Art Deco stepped corner inlays
        c.save();
        c.shadowColor = "rgba(0,0,0,0.72)";
        c.shadowBlur = 18;
        c.strokeStyle = "rgba(18, 6, 4, 0.85)";
        c.lineWidth = 6;
        traceWellPath(railW);
        c.stroke();
        c.restore();

        // Outer & inner brass deco fillets on the mahogany rail
        c.save();
        c.strokeStyle = metalGrad(0, 0, w, h);
        c.lineWidth = 2.4;
        c.globalAlpha = 0.86;
        traceWellPath(railW * 0.62, 4);
        c.stroke();
        c.lineWidth = 1.4;
        c.globalAlpha = 0.62;
        traceWellPath(railW * 0.36, 7);
        c.stroke();
        c.restore();

        // Stepped Art Deco brass corner fans & chevron inlays
        const s = minDim * 0.145;
        for (let i = 0; i < 4; i++) {
          drawCornerTransform(i, () => {
            c.save();
            c.shadowColor = "rgba(0,0,0,0.65)";
            c.shadowBlur = 10;
            c.shadowOffsetX = 2;
            c.shadowOffsetY = 3;

            const mg = metalGrad(0, 0, s, s);
            c.strokeStyle = mg;
            c.fillStyle = mg;

            // Stepped L-bracket plate
            c.beginPath();
            c.moveTo(railW * 0.25, railW * 0.25);
            c.lineTo(s * 1.15, railW * 0.25);
            c.lineTo(s * 1.15, railW * 0.72);
            c.lineTo(railW * 0.72, railW * 0.72);
            c.lineTo(railW * 0.72, s * 1.15);
            c.lineTo(railW * 0.25, s * 1.15);
            c.closePath();
            c.globalAlpha = 0.85;
            c.fill();

            // Inner stepped deco fan rays into the well corner
            c.globalAlpha = 0.58;
            c.lineWidth = 2.0;
            const ox = railW * 0.72;
            const oy = railW * 0.72;
            for (let k = 0; k < 5; k++) {
              const ang = (k / 4) * (Math.PI / 2);
              const len = k % 2 === 0 ? s * 0.72 : s * 0.52;
              c.beginPath();
              c.moveTo(ox, oy);
              c.lineTo(ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
              c.stroke();
            }
            // Quarter-circle deco arcs
            c.beginPath();
            c.arc(ox, oy, s * 0.42, 0, Math.PI / 2);
            c.stroke();
            c.beginPath();
            c.arc(ox, oy, s * 0.62, 0, Math.PI / 2);
            c.stroke();
            c.restore();

            drawRivet(railW * 0.48, railW * 0.48, minDim * 0.011);
            drawRivet(s * 0.96, railW * 0.48, minDim * 0.008);
            drawRivet(railW * 0.48, s * 0.96, minDim * 0.008);
          });
        }
      } else if (st.ornament === "vip-filigree") {
        // Inner velvet bevel shadow + champagne-gold filigree border + diamond corner clasps
        c.save();
        c.shadowColor = "rgba(0,0,0,0.8)";
        c.shadowBlur = 20;
        c.strokeStyle = "rgba(18, 8, 28, 0.92)";
        c.lineWidth = 6;
        traceWellPath(railW);
        c.stroke();
        c.restore();

        c.save();
        const gStroke = metalGrad(0, 0, w, h);
        c.strokeStyle = gStroke;
        c.lineWidth = 3.0;
        c.globalAlpha = 0.88;
        traceWellPath(railW + 5, -2);
        c.stroke();
        c.lineWidth = 1.4;
        c.globalAlpha = 0.62;
        traceWellPath(railW * 0.52, 5);
        c.stroke();

        // Delicate filigree beads along the gold border
        c.fillStyle = gStroke;
        c.globalAlpha = 0.72;
        const step = minDim * 0.055;
        for (let x = railW + step; x < w - railW - step * 0.5; x += step) {
          c.beginPath();
          c.arc(x, railW * 0.52, 2.2, 0, Math.PI * 2);
          c.arc(x, h - railW * 0.52, 2.2, 0, Math.PI * 2);
          c.fill();
        }
        for (let y = railW + step; y < h - railW - step * 0.5; y += step) {
          c.beginPath();
          c.arc(railW * 0.52, y, 2.2, 0, Math.PI * 2);
          c.arc(w - railW * 0.52, y, 2.2, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();

        const s = minDim * 0.15;
        for (let i = 0; i < 4; i++) {
          drawCornerTransform(i, () => {
            c.save();
            c.shadowColor = "rgba(0,0,0,0.7)";
            c.shadowBlur = 10;
            const mg = metalGrad(0, 0, s, s);
            c.strokeStyle = mg;
            c.fillStyle = mg;
            c.lineWidth = 2.4;

            // Ornamental corner scroll curves
            c.globalAlpha = 0.78;
            c.beginPath();
            c.moveTo(railW * 0.4, s * 1.15);
            c.bezierCurveTo(railW * 0.4, railW * 0.9, railW * 0.9, railW * 0.4, s * 1.15, railW * 0.4);
            c.stroke();

            c.beginPath();
            c.moveTo(railW + 8, s * 0.95);
            c.bezierCurveTo(railW + 26, s * 0.65, s * 0.65, railW + 26, s * 0.95, railW + 8);
            c.stroke();

            // Corner diamond filigree gem plate
            const cx = railW * 0.58;
            const cy = railW * 0.58;
            const dr = minDim * 0.024;
            c.globalAlpha = 0.94;
            c.beginPath();
            c.moveTo(cx, cy - dr);
            c.lineTo(cx + dr, cy);
            c.lineTo(cx, cy + dr);
            c.lineTo(cx - dr, cy);
            c.closePath();
            c.fill();

            if (st.metalAccent) {
              c.fillStyle = st.metalAccent;
              c.beginPath();
              c.moveTo(cx, cy - dr * 0.52);
              c.lineTo(cx + dr * 0.52, cy);
              c.lineTo(cx, cy + dr * 0.52);
              c.lineTo(cx - dr * 0.52, cy);
              c.closePath();
              c.fill();
            }
            c.restore();
          });
        }
      } else if (st.ornament === "cabin-lodge") {
        // Forged hammered copper corner straps + rivets + subtle dark pine needle sprigs at outer corners
        const strapLen = minDim * 0.21;
        const strapW = minDim * 0.062;
        const pad = minDim * 0.022;

        for (let i = 0; i < 4; i++) {
          drawCornerTransform(i, () => {
            // Subtle dark pine needles tucked under the copper straps along outer edge
            c.save();
            const drawSprig = (ox: number, oy: number, angle: number, len: number) => {
              c.save();
              c.translate(ox, oy);
              c.rotate(angle);
              c.strokeStyle = "#0e2217";
              c.lineWidth = 2.6;
              c.beginPath();
              c.moveTo(0, 0);
              c.lineTo(len, 0);
              c.stroke();
              for (let t = 0.14; t <= 0.96; t += 0.07) {
                const bx = len * t;
                const nl = len * (0.28 - t * 0.12);
                c.strokeStyle = t % 0.14 < 0.08 ? "#143523" : "#1c4830";
                c.lineWidth = 1.6;
                c.beginPath();
                c.moveTo(bx, 0);
                c.lineTo(bx + nl * 0.72, -nl * 0.62);
                c.moveTo(bx, 0);
                c.lineTo(bx + nl * 0.72, nl * 0.62);
                c.stroke();
              }
              c.restore();
            };
            c.globalAlpha = 0.84;
            drawSprig(pad * 0.8, pad * 0.8, 0.42, strapLen * 1.15);
            drawSprig(pad * 0.8, pad * 0.8, 1.08, strapLen * 1.05);
            drawSprig(strapLen * 0.45, pad * 0.6, 0.18, strapLen * 0.82);
            c.restore();

            // Forged hammered copper L-strap with bevel highlight & drop shadow
            c.save();
            c.shadowColor = "rgba(0,0,0,0.78)";
            c.shadowBlur = 14;
            c.shadowOffsetX = 3;
            c.shadowOffsetY = 4;

            const cg = metalGrad(pad, pad, pad + strapLen, pad + strapLen);
            c.fillStyle = cg;
            c.beginPath();
            c.moveTo(pad, pad);
            c.lineTo(pad + strapLen, pad);
            c.lineTo(pad + strapLen - strapW * 0.35, pad + strapW);
            c.lineTo(pad + strapW, pad + strapW);
            c.lineTo(pad + strapW, pad + strapLen - strapW * 0.35);
            c.lineTo(pad, pad + strapLen);
            c.closePath();
            c.fill();

            // Subtle hammered copper dimples across the strap
            c.clip();
            for (let hy = pad; hy < pad + strapLen; hy += 9) {
              for (let hx = pad; hx < pad + strapLen; hx += 9) {
                const n = Math.sin(hx * 0.7 + hy * 1.1);
                c.fillStyle = n > 0 ? "rgba(255,224,185,0.08)" : "rgba(30,10,4,0.12)";
                c.beginPath();
                c.arc(hx + n * 2, hy - n * 2, 3.2, 0, Math.PI * 2);
                c.fill();
              }
            }
            c.strokeStyle = "rgba(255, 222, 188, 0.45)";
            c.lineWidth = 2.0;
            c.stroke();
            c.restore();

            drawRivet(pad + strapW * 0.48, pad + strapW * 0.48, minDim * 0.012);
            drawRivet(pad + strapLen * 0.72, pad + strapW * 0.48, minDim * 0.0095);
            drawRivet(pad + strapW * 0.48, pad + strapLen * 0.72, minDim * 0.0095);
          });
        }
      } else if (st.ornament === "observatory-astrolabe") {
        // Inlaid silver-and-brass celestial astrolabe rings around the rim (center stays clear!)
        const cx = w * 0.5;
        const cy = h * 0.5;
        const rInner = minDim * 0.43;
        const rMid = minDim * 0.49;
        const rOuter = minDim * 0.55;

        c.save();
        // Mask out the central card zone cleanly so astrolabe lines stay strictly peripheral
        const maskCanvas = document.createElement("canvas");
        maskCanvas.width = w;
        maskCanvas.height = h;
        const mc = maskCanvas.getContext("2d")!;
        const rg = mc.createRadialGradient(cx, cy, minDim * 0.30, cx, cy, Math.max(w, h) * 0.60);
        rg.addColorStop(0, "rgba(255,255,255,0)");
        rg.addColorStop(0.28, "rgba(255,255,255,0.14)");
        rg.addColorStop(0.62, "rgba(255,255,255,0.85)");
        rg.addColorStop(1, "rgba(255,255,255,1)");
        mc.fillStyle = rg;
        mc.fillRect(0, 0, w, h);

        const astroCanvas = document.createElement("canvas");
        astroCanvas.width = w;
        astroCanvas.height = h;
        const ac = astroCanvas.getContext("2d")!;

        const silver = st.metalHi;
        const brass = st.metalAccent || st.metalMid;

        // Engraved dark groove + metallic inlaid silver & brass concentric astrolabe rings
        ac.lineCap = "round";
        for (const [rad, lw, col, dash] of [
          [rInner, 2.2, silver, [10, 14]],
          [rMid, 3.2, brass, []],
          [rOuter, 2.0, silver, [4, 10]],
        ] as const) {
          ac.save();
          if (dash.length) ac.setLineDash([...dash]);
          ac.strokeStyle = "rgba(4, 6, 14, 0.72)";
          ac.lineWidth = lw + 2.5;
          ac.beginPath();
          ac.arc(cx + 1, cy + 1.5, rad, 0, Math.PI * 2);
          ac.stroke();

          ac.strokeStyle = col;
          ac.lineWidth = lw;
          ac.globalAlpha = 0.88;
          ac.beginPath();
          ac.arc(cx, cy, rad, 0, Math.PI * 2);
          ac.stroke();
          ac.restore();
        }

        // Degree ticks along rMid
        ac.strokeStyle = brass;
        for (let deg = 0; deg < 360; deg += 5) {
          const rad = (deg * Math.PI) / 180;
          const isMajor = deg % 30 === 0;
          const len = isMajor ? 15 : 6;
          ac.lineWidth = isMajor ? 2.2 : 1.1;
          ac.globalAlpha = isMajor ? 0.86 : 0.55;
          ac.beginPath();
          ac.moveTo(cx + Math.cos(rad) * (rMid - len), cy + Math.sin(rad) * (rMid - len));
          ac.lineTo(cx + Math.cos(rad) * (rMid + len * 0.45), cy + Math.sin(rad) * (rMid + len * 0.45));
          ac.stroke();
        }

        // Corner brass compass rose & silver sextant arcs
        const cOff = minDim * 0.115;
        const cR = minDim * 0.056;
        for (const [px, py] of [
          [cOff, cOff],
          [w - cOff, cOff],
          [cOff, h - cOff],
          [w - cOff, h - cOff],
        ]) {
          ac.save();
          ac.shadowColor = "rgba(0,0,0,0.65)";
          ac.shadowBlur = 4;
          ac.strokeStyle = brass;
          ac.lineWidth = 2.2;
          ac.globalAlpha = 0.90;
          ac.beginPath();
          ac.arc(px, py, cR, 0, Math.PI * 2);
          ac.stroke();
          ac.strokeStyle = silver;
          ac.lineWidth = 1.4;
          ac.beginPath();
          ac.arc(px, py, cR * 0.62, 0, Math.PI * 2);
          ac.stroke();
          // 4-point star inside corner medallion
          ac.fillStyle = brass;
          ac.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            const r = k % 2 === 0 ? cR * 0.58 : cR * 0.17;
            const sx = px + Math.cos(a) * r;
            const sy = py + Math.sin(a) * r;
            if (k === 0) ac.moveTo(sx, sy);
            else ac.lineTo(sx, sy);
          }
          ac.closePath();
          ac.fill();
          ac.restore();
        }

        // Apply radial mask so center remains serene obsidian-indigo
        ac.globalCompositeOperation = "destination-in";
        ac.drawImage(maskCanvas, 0, 0);

        c.drawImage(astroCanvas, 0, 0);
        c.restore();
      }

      return out.toDataURL("image/png");
    },
    {
      w: width,
      h: height,
      vert: QUAD_VERTEX_SHADER,
      fragSrc: frag,
      st: style,
    },
  );

  return savePngBase64AsWebp(base64Png, width, height, outPath, quality);
}
