/**
 * Shared GLSL ES 3.00 procedural material, height-field, and lighting library
 * for WebGL2 multi-layer painterly rendering in `scripts/art-synth/`.
 */

export const QUAD_VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

export const GLSL_NOISE_LIB = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    sum += amp * vnoise(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return sum;
}

float ridgedFbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    float n = 1.0 - abs(vnoise(p) * 2.0 - 1.0);
    sum += amp * n * n;
    p = rot * p * 2.07 + vec2(9.2, 13.4);
    amp *= 0.5;
  }
  return sum;
}

// Returns (distToCellCenter, distToEdge) for organic Voronoi pebbles / hammered metal
vec2 voronoi(vec2 p) {
  vec2 n = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  float sq1 = sqrt(d1);
  float sq2 = sqrt(d2);
  return vec2(sq1, sq2 - sq1);
}

// Painterly wood plank grain with knots and organic fiber wobble
float woodPattern(vec2 px, float plankSize, float seed, out float seamMask, out float knotMask) {
  float plankIdx = floor(px.y / plankSize);
  float localY = fract(px.y / plankSize);
  float seamDist = min(localY, 1.0 - localY) * plankSize;
  seamMask = 1.0 - smoothstep(1.2, 4.5, seamDist);

  float offX = hash21(vec2(plankIdx, seed)) * 320.0;
  vec2 gp = vec2(px.x + offX, px.y);

  // Subtle knots per plank
  float knotCell = floor((gp.x + 110.0) / 520.0);
  float kx = (knotCell + 0.35 + 0.3 * hash21(vec2(plankIdx, knotCell + seed))) * 520.0;
  float ky = (plankIdx + 0.28 + 0.44 * hash21(vec2(knotCell, plankIdx + seed))) * plankSize;
  vec2 kd = vec2((gp.x - kx) * 0.45, gp.y - ky);
  float kr = length(kd);
  knotMask = exp(-kr * kr / 1800.0) * step(0.42, hash21(vec2(knotCell * 3.1, plankIdx + seed)));

  float warp = fbm(vec2(gp.x * 0.0045, gp.y * 0.022 + plankIdx * 4.3)) * 22.0;
  float ring = sin((gp.y * 0.16 + warp + knotMask * 14.0) * 1.4);
  float fineFiber = vnoise(vec2(gp.x * 0.06, gp.y * 0.55));
  float plankTone = hash21(vec2(plankIdx + 1.7, seed + 5.1));
  return clamp(0.42 + 0.22 * ring + 0.18 * fineFiber + 0.18 * (plankTone - 0.5) - seamMask * 0.55 - knotMask * 0.22, 0.0, 1.0);
}

// Crushed velvet / woven luxury baize height & directional sheen
float velvetHeight(vec2 px, float seed) {
  float pile = fbm(px * 0.028 + seed * 11.3);
  float nap = fbm(px * 0.095 - seed * 5.7);
  float weave = 0.5 + 0.5 * sin(px.x * 0.85) * sin(px.y * 0.85);
  float crush = ridgedFbm(px * 0.012 + vec2(pile * 1.6, nap * 1.6));
  return clamp(0.42 * pile + 0.28 * nap + 0.20 * crush + 0.10 * weave, 0.0, 1.0);
}

// Black-veined dark marble height & mineral vein factor (returns vec2(height, veinGlow))
vec2 marblePattern(vec2 px, float seed) {
  vec2 q = px * 0.0042 + seed * 7.1;
  float w1 = fbm(q);
  float w2 = fbm(q + vec2(w1 * 2.1, -w1 * 1.7));
  float veinA = pow(1.0 - abs(sin((q.x + q.y * 0.7 + w2 * 3.4) * 3.2)), 14.0);
  float veinB = pow(1.0 - abs(sin((q.x * 0.6 - q.y + w1 * 2.8) * 5.0)), 18.0) * 0.65;
  float crystal = fbm(px * 0.035 + w2 * 2.0);
  float h = clamp(0.55 * crystal + 0.25 * w2 + 0.20 * veinA, 0.0, 1.0);
  return vec2(h, clamp(veinA + veinB, 0.0, 1.0));
}

// Carved midnight slate / flagstone surface with chipped cracks & organic stone relief
float slatePattern(vec2 px, float seed, out float seamMask) {
  float rowH = 148.0;
  float row = floor(px.y / rowH);
  float ly = fract(px.y / rowH);
  float colW = 228.0 + 56.0 * hash21(vec2(row, seed));
  float rowOff = mod(row, 2.0) * (colW * 0.48) + 28.0 * hash21(vec2(row * 3.1, seed));
  float col = floor((px.x + rowOff) / colW);
  float lx = fract((px.x + rowOff) / colW);

  float jitter = (fbm(px * 0.032 + seed) - 0.5) * 9.0;
  float dEdge = min(min(ly, 1.0 - ly) * rowH, min(lx, 1.0 - lx) * colW) + jitter;
  seamMask = 1.0 - smoothstep(1.2, 6.5, dEdge);

  // Subtle carved hairline fissures across stone faces
  float crackWarp = fbm(px * 0.014 + seed * 2.3);
  float crack = 1.0 - smoothstep(0.0, 0.055, abs(fbm(px * 0.019 + vec2(crackWarp * 1.4, -crackWarp)) - 0.5));
  float grain = fbm(px * 0.02 + vec2(row * 3.1, col * 7.3));
  float micro = vnoise(px * 0.16);
  float stoneVar = hash21(vec2(row + 2.0, col + seed));
  return clamp(0.42 * grain + 0.24 * micro + 0.18 * stoneVar - seamMask * 0.58 - crack * 0.22 + 0.14, 0.0, 1.0);
}
`;
