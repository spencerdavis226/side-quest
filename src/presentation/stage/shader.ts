// The shader stage (The Quest 2.1, overhauled 2026-12-31): one full-screen
// quad, one fragment shader, shared dynamic point lights (4 slots), live gyro
// tilt parallax, and game-state tension. Draws at capped resolution, halves it
// if frames run long, pauses when hidden or idle, draws one still frame under
// Reduced Motion, and releases its context on unmount. Display only.

import {
  getTableTension,
  MAX_DYNAMIC_LIGHTS,
  MAX_PROP_LIGHTS,
  packActiveLights,
  packPropLights,
  themeLightFor,
} from "../lighting";
export type { TableShaderSpec } from "./scenes";
export { tableShaderFor } from "./scenes";

const MIN_FRAME_MS = 1000 / 60 - 0.5;

const VERTEX = `#version 300 es
in vec2 p;
out vec2 uv;
void main() {
  uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

/** Shared noise, vignette, prop lamp halos, and 4-slot dynamic point lights. */
const COMMON = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform float time;
uniform vec2 size;
uniform vec3 bright;
uniform vec3 deep;
uniform float rage;
uniform vec2 tilt;
uniform float kind;
uniform float tension;
uniform float flickerAmp;
uniform vec4 lights[4];
uniform vec3 lightColors[4];
uniform vec4 propLights[2];
uniform vec3 propColors[2];
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm3(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}
// Darkens the edges so the card stays the brightest thing on the table.
float vignette(vec2 q) {
  vec2 d = q - 0.5;
  return smoothstep(0.95, 0.25, length(d * vec2(1.1, 0.9)));
}
// Accumulate live transient point lights (Nat 20, fuse sparks, dice impacts, candle).
vec3 dynamicLights(vec2 q, float aspect) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float inten = lights[i].w;
    if (inten <= 0.001) continue;
    vec2 d = (q - lights[i].xy) * vec2(aspect, 1.0);
    float r = max(0.04, lights[i].z);
    float dist2 = dot(d, d);
    float halo = exp(-dist2 / (r * r));
    float core = exp(-dist2 / (r * r * 0.14)) * 0.45;
    acc += lightColors[i] * (halo + core) * inten;
  }
  return acc;
}
// Soft flickering glow anchored to painted tabletop lamps & candles.
vec3 propGlow(vec2 q, float aspect) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float inten = propLights[i].w;
    if (inten <= 0.001) continue;
    vec2 d = (q - propLights[i].xy) * vec2(aspect, 1.0);
    float r = max(0.05, propLights[i].z);
    float dist2 = dot(d, d);
    float halo = exp(-dist2 / (r * r));
    float core = exp(-dist2 / (r * r * 0.12)) * 0.35;
    acc += propColors[i] * (halo + core) * inten;
  }
  return acc;
}
`;

/** Each lair & tabletop lighting shader. */
export const SCENES = {
  // The Fire Caverns: heat rising, a floor of embers, sparks.
  fire: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.04;
  float t = time * (0.25 + rage * 0.25);
  float heat = fbm(vec2(p.x * 2.2, p.y * 1.4 - t * 1.6) + fbm(p * 3.0 - t) * 0.6);
  float floorGlow = smoothstep(0.75, 0.0, q.y) * (0.55 + 0.45 * heat);
  float tongues = smoothstep(0.35, 0.95, heat) * smoothstep(1.0, 0.1, q.y);
  vec3 c = deep * 0.18;
  c += deep * floorGlow * (0.8 + rage * 0.6);
  c += bright * tongues * (0.35 + rage * 0.4);
  vec2 g = vec2(p.x * 26.0, p.y * 14.0 - time * (2.5 + rage * 2.0));
  vec2 cell = floor(g);
  float h = hash(cell);
  vec2 f = fract(g) - vec2(0.5 + 0.3 * sin(h * 40.0 + time), 0.5);
  float spark = step(0.93, h) * smoothstep(0.08, 0.0, length(f));
  c += bright * spark * (0.9 + rage) * smoothstep(1.0, 0.2, q.y);
  c += dynamicLights(q, aspect) * 0.72;
  color = vec4(c * vignette(q), 1.0);
}`,
  // The Frozen Pass: drifting snow, a cold aurora, frost at the edges.
  frost: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.03;
  float t = time * 0.12;
  float aurora = fbm(vec2(p.x * 1.6 + t, p.y * 3.0 - t * 0.5));
  float band = smoothstep(0.25, 0.0, abs(q.y - 0.72 - 0.08 * sin(p.x * 2.0 + time * 0.3)));
  vec3 c = mix(deep * 0.12, deep * 0.35, q.y);
  c += bright * band * aurora * (0.55 + rage * 0.4);
  float edge = smoothstep(0.32, 0.5, length(q - 0.5));
  float frostTex = fbm(p * 18.0);
  c += vec3(0.85, 0.95, 1.0) * edge * smoothstep(0.45, 0.8, frostTex) * 0.35;
  for (int i = 0; i < 3; i++) {
    float s = float(i) + 1.0;
    vec2 g = vec2(p.x * 10.0 * s + sin(time * 0.6 + s) * 0.6, p.y * 10.0 * s + time * (0.6 + 0.3 * s) * (1.0 + rage));
    vec2 cell = floor(g);
    float h = hash(cell + s * 13.0);
    vec2 f = fract(g) - 0.5;
    c += vec3(0.9, 0.97, 1.0) * step(0.86, h) * smoothstep(0.12 / s, 0.0, length(f)) * (0.9 / s);
  }
  c += dynamicLights(q, aspect) * 0.72;
  color = vec4(c * vignette(q), 1.0);
}`,
  // The Sunken Coast: water overhead, caustics and drifting light.
  tide: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = (vec2(q.x * aspect, q.y) + tilt * 0.03) * 3.0;
  float t = time * (0.35 + rage * 0.3);
  vec2 w = p + vec2(fbm(p + t), fbm(p - t + 3.1)) * 1.4;
  float caustic = pow(1.0 - abs(sin(w.x * 2.2) * sin(w.y * 2.2)), 7.0);
  vec3 c = mix(deep * 0.12, deep * 0.45, q.y);
  c += bright * caustic * 0.35 * smoothstep(0.0, 1.0, q.y);
  float ray = smoothstep(0.7, 1.0, sin(q.x * 9.0 + q.y * 3.0 + time * 0.4)) * q.y;
  c += bright * ray * 0.12;
  vec2 g = vec2(p.x * 4.0, p.y * 3.0 - time * 1.2);
  vec2 cell = floor(g);
  float h = hash(cell);
  vec2 f = fract(g) - 0.5;
  float r = length(f);
  c += bright * step(0.9, h) * smoothstep(0.12, 0.09, r) * smoothstep(0.05, 0.1, r) * 0.8;
  c += dynamicLights(q, aspect) * 0.72;
  color = vec4(c * vignette(q), 1.0);
}`,
  // Living card foil (prism = 0, gold = 1, silver = 2): thin-film / brushed
  // metallic bands, tilt-reactive specular sweep, and twinkling glints.
  foil: `
vec3 film(float t) {
  return 0.5 + 0.5 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.67)));
}
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y);
  float t = time * 0.12;
  float n = fbm(p * 3.0 + t + tilt * 0.55);
  float shift = dot(tilt, vec2(0.85, -0.7));
  float bands = q.x * 1.3 + q.y * 0.9 + n * 0.6 - t * 1.8 + shift * 1.5;
  // Tilt-driven sheen plus gentle periodic sweep.
  float sweepPos = fract(t * 0.75) * 2.6 - 0.8 + shift * 0.85;
  float diag = (q.x + 1.0 - q.y) * 0.5;
  float sweep = smoothstep(0.22, 0.0, abs(sweepPos - diag));
  float spec = smoothstep(0.45, 0.0, length(q - (vec2(0.5) + tilt * vec2(0.4, -0.4))));
  // Glints: tiny stars that twinkle and shift smoothly with tilt.
  vec2 g = p * vec2(34.0, 34.0);
  vec2 cell = floor(g);
  float h = hash(cell);
  float tw = 0.5 + 0.5 * sin(time * 3.0 + h * 40.0 + shift * 9.5);
  float star = step(0.962, h) * smoothstep(0.12, 0.0, length(fract(g) - 0.5)) * tw;

  vec3 c;
  float a;
  if (kind > 1.5) {
    float brushed = 0.5 + 0.5 * sin((q.x * 14.0 - q.y * 10.0) + shift * 6.0 + n * 2.0);
    c = mix(vec3(0.68, 0.78, 0.92), vec3(0.96, 0.99, 1.0), brushed * 0.65 + spec * 0.35);
    a = 0.16 + 0.24 * sweep + 0.18 * spec + star * 0.85;
  } else if (kind > 0.5) {
    float leaf = 0.5 + 0.5 * cos(bands * 3.2);
    c = mix(vec3(0.84, 0.58, 0.16), vec3(1.0, 0.92, 0.64), leaf * 0.6 + spec * 0.4);
    a = 0.18 + 0.28 * sweep + 0.2 * spec + star * 0.9;
  } else {
    c = film(bands);
    a = 0.22 + 0.26 * sweep + 0.16 * spec + star * 0.92;
  }
  vec3 rgb = mix(c, mix(vec3(1.0), bright, 0.35), sweep * 0.45 + star);
  vec3 dyn = dynamicLights(q, aspect);
  rgb += dyn * 0.52;
  a = clamp(a + max(dyn.r, max(dyn.g, dyn.b)) * 0.32, 0.0, 0.98);
  color = vec4(rgb * a, a);
}`,
  // Sunlit water caustics (Summer / Sunken Coast), reactive to tilt & dynamic flashes.
  caustics: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = (vec2(q.x * aspect, q.y) + tilt * 0.045) * 2.8;
  float t = time * (0.24 + tension * 0.12);
  vec2 w = p + vec2(fbm3(p + t), fbm3(p - t + 2.7)) * 1.15;
  float c = pow(1.0 - abs(sin(w.x * 2.0) * sin(w.y * 2.0)), 6.0);
  float rim = smoothstep(0.2, 0.56, length((q - 0.5) * vec2(1.0, 0.85)));
  vec3 base = mix(deep, bright, 0.72) * c * rim * (0.25 + tension * 0.08);
  vec3 dyn = dynamicLights(q, aspect) * 0.75 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Dappled swaying canopy god-rays (Spring / Old Forest / Ancient Temple / League Route).
  canopy: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.05;
  float t = time * (0.14 + tension * 0.08);
  float rays = 0.5 + 0.5 * sin(p.x * 5.2 + q.y * 2.4 + sin(t + p.x * 1.4) * 1.2);
  float leaf = fbm3(p * 3.6 + vec2(t * 0.6, -t * 0.3));
  float rim = smoothstep(0.22, 0.58, length((q - 0.5) * vec2(1.0, 0.85)));
  float a0 = pow(rays, 2.8) * smoothstep(0.3, 0.78, leaf) * rim * (0.26 + tension * 0.08);
  vec3 base = mix(deep, bright, 0.72) * a0;
  vec3 dyn = dynamicLights(q, aspect) * 0.75 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Counter-rotating luminous arcane floor sigil rings (Arcane Sanctum / Tower / Hidden).
  arcane: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = (q - 0.5 + tilt * 0.03) * vec2(aspect, 1.0);
  float r = length(p);
  float ang = atan(p.y, p.x);
  float spd = 1.0 + tension * 0.75;
  float ring1 = smoothstep(0.013, 0.0, abs(r - 0.44)) * (0.55 + 0.45 * sin(ang * 12.0 + time * 0.38 * spd));
  float ring2 = smoothstep(0.01, 0.0, abs(r - 0.36)) * (0.55 + 0.45 * sin(ang * 18.0 - time * 0.52 * spd));
  float halo = smoothstep(0.56, 0.3, r) * smoothstep(0.2, 0.4, r) * (0.5 + 0.5 * sin(time * 0.9 * spd));
  float a0 = (ring1 * 0.28 + ring2 * 0.22 + halo * (0.07 + tension * 0.06));
  vec3 base = mix(deep, bright, 0.76) * a0;
  vec3 dyn = dynamicLights(q, aspect) * 0.78 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Warm organic hearth firelight waves (Tavern / Dragonhold / Cabin / Autumn / Mines).
  hearth: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.04;
  float t = time * (0.24 + tension * 0.16);
  float wave = fbm3(vec2(p.x * 1.8 + sin(t) * 0.3, p.y * 1.5 - t * 0.9));
  float rim = smoothstep(0.22, 0.58, length((q - 0.5) * vec2(1.0, 0.88)));
  float fAmp = clamp(max(0.08, flickerAmp) * 1.15, 0.08, 0.24);
  float flicker = mix(1.0 - fAmp, 1.0, 0.5 + 0.5 * sin(time * (3.2 + tension * 2.0) + wave * 4.2));
  float a0 = smoothstep(0.32, 0.86, wave) * rim * flicker * (0.24 + tension * 0.12);
  vec3 base = mix(deep, bright, wave) * a0;
  vec3 dyn = dynamicLights(q, aspect) * 0.78 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Overhead celestial aurora ribbons (Winter / Starlight / Frozen Pass).
  aurora: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.035;
  float t = time * (0.14 + tension * 0.08);
  float n = fbm3(vec2(p.x * 1.5 + t, p.y * 2.4 - t * 0.4));
  float band = smoothstep(0.26, 0.0, abs(q.y - 0.78 - 0.07 * sin(p.x * 2.4 + t * 2.0)));
  float band2 = smoothstep(0.22, 0.0, abs(q.y - 0.22 + 0.06 * cos(p.x * 2.1 - t * 1.6))) * 0.55;
  float rim = smoothstep(0.18, 0.54, length((q - 0.5) * vec2(1.0, 0.85)));
  float a0 = (band + band2) * n * rim * (0.3 + tension * 0.09);
  vec3 base = mix(deep, bright, n) * a0;
  vec3 dyn = dynamicLights(q, aspect) * 0.78 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // 1920s Speakeasy: roving Art Deco brass spotlights + slow smoky lounge haze.
  speakeasy: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.04;
  float t = time * 0.22;
  vec2 src1 = vec2(0.15 * aspect, 1.05);
  vec2 src2 = vec2(0.85 * aspect, 1.05);
  vec2 d1 = normalize(p - src1);
  vec2 d2 = normalize(p - src2);
  vec2 dir1 = normalize(vec2(0.28 + 0.24 * sin(t), -1.0));
  vec2 dir2 = normalize(vec2(-0.28 + 0.24 * cos(t * 0.83), -1.0));
  float beam1 = pow(max(0.0, dot(d1, dir1)), 14.0);
  float beam2 = pow(max(0.0, dot(d2, dir2)), 14.0);
  float haze = fbm3(p * 2.2 + vec2(t * 0.35, -t * 0.18));
  float rim = smoothstep(0.18, 0.54, length((q - 0.5) * vec2(1.0, 0.88)));
  vec3 base = (bright * (beam1 + beam2) * (0.55 + 0.45 * haze) * 0.26 + deep * haze * rim * 0.12) * (1.0 + tension * 0.3);
  vec3 dyn = dynamicLights(q, aspect) * 0.78 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // VIP Lounge: velvet sheen waves + diagonal refracted champagne crystal rays.
  vip: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.05;
  float t = time * 0.18;
  float silk = fbm3(p * 2.4 + vec2(t * 0.4, -t * 0.25));
  float prism = pow(0.5 + 0.5 * sin(p.x * 6.5 - p.y * 4.5 + silk * 3.0 + t * 1.4), 5.0);
  float rim = smoothstep(0.2, 0.56, length((q - 0.5) * vec2(1.0, 0.86)));
  vec3 base = mix(deep, bright, prism) * (prism * 0.2 + silk * 0.12) * rim * (1.0 + tension * 0.28);
  vec3 dyn = dynamicLights(q, aspect) * 0.78 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Gilded Crusade: angled cathedral rose-window sunbeams with warm crimson/gold dust.
  cathedral: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.04;
  float t = time * 0.12;
  float diag = p.x * 0.78 + q.y * 0.62;
  float shafts = pow(0.5 + 0.5 * sin(diag * 11.0 + sin(t + p.x * 1.5) * 0.5), 4.0);
  float dust = fbm3(p * 3.0 - vec2(0.0, t * 0.45));
  float rim = smoothstep(0.18, 0.56, length((q - 0.5) * vec2(1.0, 0.85)));
  vec3 base = mix(deep, bright, 0.78) * shafts * (0.55 + 0.45 * dust) * rim * (0.28 + tension * 0.1);
  vec3 dyn = dynamicLights(q, aspect) * 0.78 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Championship Gold / League Champion: sweeping stadium floodlight shafts.
  stadium: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.045;
  float t = time * (0.28 + tension * 0.22);
  float sweep1 = pow(max(0.0, 1.0 - abs((q.x - 0.5) * 1.35 + (q.y - 1.0) * 0.45 - 0.35 * sin(t))), 5.0);
  float sweep2 = pow(max(0.0, 1.0 - abs((q.x - 0.5) * 1.35 - (q.y - 1.0) * 0.45 + 0.35 * cos(t * 0.82))), 5.0);
  float rim = smoothstep(0.18, 0.54, length((q - 0.5) * vec2(1.0, 0.88)));
  vec3 base = (bright * sweep1 * 0.22 + mix(deep, bright, 0.55) * sweep2 * 0.2) * rim * (1.0 + tension * 0.3);
  vec3 dyn = dynamicLights(q, aspect) * 0.8 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Shadow Syndicate / Hideout / Rival: crimson/violet neon sweeps + obsidian rim pulse.
  syndicate: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.05;
  float t = time * (0.32 + tension * 0.25);
  float scan = pow(0.5 + 0.5 * sin(p.x * 4.5 + p.y * 2.5 - t * 2.4), 6.0);
  float pulse = 0.72 + 0.28 * sin(time * 2.4 + p.y * 3.0);
  float haze = fbm3(p * 2.6 + vec2(t * 0.3, -t * 0.4));
  float rim = smoothstep(0.2, 0.56, length((q - 0.5) * vec2(1.0, 0.86)));
  vec3 base = (bright * scan * 0.22 + deep * haze * pulse * 0.24) * rim * (1.0 + tension * 0.35);
  vec3 dyn = dynamicLights(q, aspect) * 0.82 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
  // Crypt & Marsh: drifting volumetric lantern fog & eerie bioluminescent swells.
  mist: `
void main() {
  vec2 q = uv;
  float aspect = size.x / size.y;
  vec2 p = vec2(q.x * aspect, q.y) + tilt * 0.03;
  float t = time * 0.14;
  float fog1 = fbm3(p * 2.0 + vec2(t * 0.45, -t * 0.2));
  float fog2 = fbm3(p * 3.4 - vec2(t * 0.3, t * 0.25));
  float swell = smoothstep(0.32, 0.82, fog1 * 0.65 + fog2 * 0.35);
  float rim = smoothstep(0.2, 0.58, length((q - 0.5) * vec2(1.0, 0.86)));
  vec3 base = mix(deep, bright, fog2) * swell * rim * (0.26 + tension * 0.1);
  vec3 dyn = dynamicLights(q, aspect) * 0.78 + propGlow(q, aspect) * 0.56;
  vec3 rgb = base + dyn;
  float a = clamp(max(max(rgb.r, rgb.g), rgb.b), 0.0, 0.92);
  color = vec4(rgb, a);
}`,
} as const;
export type SceneName = keyof typeof SCENES;

const rgb = (hex: string) => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};

/** Run `scene` on `canvas`. Returns controls, or null without WebGL2. */
export function runShader(
  canvas: HTMLCanvasElement,
  scene: SceneName,
  colors: { bright: string; deep: string },
  options: {
    still: boolean;
    alpha?: boolean;
    kind?: number;
    /** When true, sample the unified lighting bus (point lights + tension). */
    sceneLights?: boolean;
    /** Optional active tabletop scene/theme for prop-anchored flickering lamps. */
    propContext?: { scene?: string; tableTheme?: string };
  },
) {
  const gl = canvas.getContext("webgl2", {
    alpha: !!options.alpha,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, COMMON + SCENES[scene]));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? "link");
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(program, n);
  const uTime = u("time"),
    uSize = u("size"),
    uRage = u("rage"),
    uTilt = u("tilt"),
    uKind = u("kind"),
    uTension = u("tension"),
    uFlickerAmp = u("flickerAmp"),
    uLights = u("lights[0]"),
    uLightColors = u("lightColors[0]"),
    uPropLights = u("propLights[0]"),
    uPropColors = u("propColors[0]");
  gl.uniform3fv(u("bright"), rgb(colors.bright));
  gl.uniform3fv(u("deep"), rgb(colors.deep));
  if (uKind) gl.uniform1f(uKind, options.kind ?? 0);
  if (uFlickerAmp) {
    gl.uniform1f(
      uFlickerAmp,
      options.propContext
        ? themeLightFor(options.propContext.scene, options.propContext.tableTheme)
            .flicker
        : 0.1,
    );
  }

  const lightPosBuf = new Float32Array(MAX_DYNAMIC_LIGHTS * 4);
  const lightColBuf = new Float32Array(MAX_DYNAMIC_LIGHTS * 3);
  const propPosBuf = new Float32Array(MAX_PROP_LIGHTS * 4);
  const propColBuf = new Float32Array(MAX_PROP_LIGHTS * 3);

  // Drawn small and stretched: a soft backdrop needs few pixels.
  let resolution = 0.5;
  let rage = 0;
  let target = 0;
  let tensionSmooth = 0;
  let tiltX = 0;
  let tiltY = 0;
  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * resolution));
    const h = Math.max(1, Math.round(canvas.clientHeight * resolution));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uSize, w, h);
  };
  const start = performance.now();
  let frame = 0;
  let running = false;
  let slow = 0;
  let last = 0;
  const draw = (now: number) => {
    resize();
    rage += (target - rage) * 0.05;
    const elapsedSec = (now - start) / 1000;
    gl.uniform1f(uTime, elapsedSec);
    gl.uniform1f(uRage, rage);
    if (uTilt) gl.uniform2f(uTilt, tiltX, tiltY);
    if (options.sceneLights) {
      const targetTension = getTableTension();
      tensionSmooth += (targetTension - tensionSmooth) * 0.06;
      if (uTension) gl.uniform1f(uTension, tensionSmooth);
      packActiveLights(now, lightPosBuf, lightColBuf);
      if (uLights) gl.uniform4fv(uLights, lightPosBuf);
      if (uLightColors) gl.uniform3fv(uLightColors, lightColBuf);
      if (options.propContext && typeof window !== "undefined") {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        packPropLights(
          options.propContext.scene,
          options.propContext.tableTheme,
          elapsedSec,
          vw,
          vh,
          vw > vh * 1.2,
          propPosBuf,
          propColBuf,
        );
        if (uPropLights) gl.uniform4fv(uPropLights, propPosBuf);
        if (uPropColors) gl.uniform3fv(uPropColors, propColBuf);
      }
    } else if (uTension) {
      gl.uniform1f(uTension, 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now: number) => {
    if (!running) return;
    if (last && now - last < MIN_FRAME_MS) {
      frame = requestAnimationFrame(loop);
      return;
    }
    const frameDelta = last ? now - last : 0;
    if (frameDelta > 40) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 20 && resolution > 0.25) {
      resolution /= 2;
      slow = 0;
    }
    last = now;
    draw(now);
    frame = requestAnimationFrame(loop);
  };
  const play = () => {
    if (running || options.still) return;
    running = true;
    last = 0;
    frame = requestAnimationFrame(loop);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(frame);
  };
  draw(performance.now() + 7000);
  if (!options.still) play();
  return {
    play,
    pause,
    /** Hotter once the dragon is enraged. */
    setRage(on: boolean) {
      target = on ? 1 : 0;
      if (options.still) {
        rage = target;
        draw(performance.now() + 7000);
      }
    },
    /** Live normalized tilt vector (-1..1) for foil & tabletop light parallax. */
    setTilt(nx: number, ny: number) {
      tiltX = nx;
      tiltY = ny;
    },
    dispose() {
      pause();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
