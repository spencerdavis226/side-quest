import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SphereGeometry,
  sRGBEncoding,
  type Texture,
  WebGLRenderer,
} from "three";
import { createThemeEnvironment } from "../stage/env3d";
import { playSfx } from "../audio";
import { hapticBounce } from "../../app/haptics";
import { flashLight } from "../lighting";
import { burst } from "../../components/moments/particles";

export type BallKind = "poke" | "great" | "ultra" | "master";

export interface BallThrowSpec {
  face: number;
  need: number;
  caught: boolean;
  ball?: "great" | "ultra" | "master";
  master?: boolean;
}

export const BALL_THROW_MS = 850;
export const BALL_SETTLE_MS = 450;
export const BALL_SHAKE_MS = 520;
export const BALL_PAUSE_MS = 850;
export const BALL_RESOLVE_MS = 300;
const BALL_WOBBLE_CYCLE_MS = BALL_SHAKE_MS + BALL_PAUSE_MS;

/** Pure helper: decide how many tense wobbles to play before resolving.
 * Critical Capture (Nat 20 or Master Ball) gets a snappy 1-wobble lock. */
export function wobbleCountFor(spec: BallThrowSpec): number {
  if (spec.master || spec.ball === "master" || spec.face === 20) return 1;
  if (spec.caught) return 3;
  const gap = Math.max(0, spec.need - spec.face);
  if (gap <= 2) return 3;
  if (gap <= 6) return 2;
  return 1;
}

/** Total 3D Poké Ball sequence duration (throw + settle + wobbles with pauses + resolve), in ms. */
export function ballStageDurationMs(spec: BallThrowSpec): number {
  return (
    BALL_THROW_MS +
    BALL_SETTLE_MS +
    wobbleCountFor(spec) * BALL_WOBBLE_CYCLE_MS +
    BALL_RESOLVE_MS
  );
}

function makeTopTexture(kind: BallKind): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  if (kind === "great") {
    g.fillStyle = "#134db8";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#d41c24";
    // Iconic angled red stripes on the upper dome.
    g.beginPath();
    g.moveTo(95, 256);
    g.lineTo(155, 80);
    g.lineTo(205, 96);
    g.lineTo(152, 256);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(417, 256);
    g.lineTo(357, 80);
    g.lineTo(307, 96);
    g.lineTo(360, 256);
    g.closePath();
    g.fill();
  } else if (kind === "ultra") {
    g.fillStyle = "#151820";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#e8b422";
    // Golden H-band across the top dome.
    g.fillRect(190, 0, 34, 256);
    g.fillRect(288, 0, 34, 256);
    g.fillRect(190, 62, 132, 34);
  } else if (kind === "master") {
    g.fillStyle = "#571e96";
    g.fillRect(0, 0, 512, 256);
    // Magenta shoulder arcs + white M crest.
    g.fillStyle = "#c92884";
    g.beginPath();
    g.ellipse(130, 140, 54, 40, -0.35, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(382, 140, 54, 40, 0.35, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f4efff";
    g.font = "900 92px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("M", 256, 152);
  } else {
    g.fillStyle = "#c8161d";
    g.fillRect(0, 0, 512, 256);
  }
  return c;
}

function makeShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, "rgba(0,0,0,0.68)");
  r.addColorStop(0.55, "rgba(0,0,0,0.28)");
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return c;
}

function makeLedPoolCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,0.85)");
  r.addColorStop(0.4, "rgba(255,255,255,0.34)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return c;
}

/** Mount a lazy 3D PBR Poké Ball capture sequence inside `container`.
 * Calls `onLanded` once the wobbles resolve (lock or break-free). */
export function mountBallStage(
  container: HTMLElement,
  spec: BallThrowSpec,
  onLanded: () => void,
): { dispose(): void; resolveNow(): void } | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  const width = container.clientWidth || 260;
  const height = container.clientHeight || 260;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(width, height, false);
  renderer.outputEncoding = sRGBEncoding;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.domElement.className = "ball-3d-canvas";
  container.append(renderer.domElement);

  const scene = new Scene();
  const env3d = createThemeEnvironment(renderer);
  scene.environment = env3d.texture;

  const camera = new PerspectiveCamera(32, width / height, 0.1, 30);
  camera.position.set(0, 0.45, 5.2);
  camera.lookAt(0, 0, 0);

  scene.add(new AmbientLight(env3d.palette.ambient, 0.14));
  const key = new DirectionalLight(env3d.palette.key, 1.18);
  key.position.set(-2.5, 4.5, 5.5);
  scene.add(key);
  const rim = new DirectionalLight(env3d.palette.rim, 0.52);
  rim.position.set(4, -1.5, 2.5);
  scene.add(rim);
  const ledLight = new PointLight(0xff4444, 0, 4);
  ledLight.position.set(0, 0, 1.35);
  scene.add(ledLight);

  const kind: BallKind =
    spec.master || spec.ball === "master"
      ? "master"
      : spec.ball ?? "poke";

  const textures: Texture[] = [];
  const geometries: { dispose(): void }[] = [];
  const materials: { dispose(): void }[] = [];

  const topTex = new CanvasTexture(makeTopTexture(kind));
  topTex.encoding = sRGBEncoding;
  textures.push(topTex);

  const topMat = new MeshPhysicalMaterial({
    map: topTex,
    roughness: 0.28,
    metalness: kind === "master" || kind === "ultra" ? 0.22 : 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.35,
  });
  const botMat = new MeshPhysicalMaterial({
    color: 0xe6e4dc,
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.32,
  });
  const bandMat = new MeshPhysicalMaterial({
    color: 0x0f1116,
    roughness: 0.62,
    metalness: 0.12,
    envMapIntensity: 0.18,
  });
  const ledMat = new MeshPhysicalMaterial({
    color: 0xeae8e2,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.28,
    metalness: 0.05,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.3,
  });
  materials.push(topMat, botMat, bandMat, ledMat);

  const topGeo = new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.47);
  const botGeo = new SphereGeometry(
    1,
    48,
    24,
    0,
    Math.PI * 2,
    Math.PI * 0.53,
    Math.PI * 0.47,
  );
  const coreGeo = new SphereGeometry(0.96, 36, 24);
  const ringGeo = new CylinderGeometry(0.27, 0.27, 0.12, 32);
  const btnGeo = new CylinderGeometry(0.17, 0.17, 0.16, 32);
  const shadowGeo = new PlaneGeometry(2.6, 2.6);
  geometries.push(topGeo, botGeo, coreGeo, ringGeo, btnGeo, shadowGeo);

  const ball = new Group();
  const topShell = new Mesh(topGeo, topMat);
  topShell.rotation.y = -Math.PI / 2;
  const botShell = new Mesh(botGeo, botMat);
  const core = new Mesh(coreGeo, bandMat);

  const buttonRing = new Mesh(ringGeo, bandMat);
  buttonRing.rotation.x = Math.PI / 2;
  buttonRing.position.z = 0.94;

  const buttonLed = new Mesh(btnGeo, ledMat);
  buttonLed.rotation.x = Math.PI / 2;
  buttonLed.position.z = 0.96;

  ball.add(core, botShell, topShell, buttonRing, buttonLed);
  scene.add(ball);

  const shadowTex = new CanvasTexture(makeShadowCanvas());
  textures.push(shadowTex);
  const shadowMat = new MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  materials.push(shadowMat);
  const shadow = new Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.04;
  scene.add(shadow);

  // Additive tabletop light pool synced to the capture LED (red wobble, emerald lock).
  const ledPoolGeo = new PlaneGeometry(3.4, 3.4);
  geometries.push(ledPoolGeo);
  const ledPoolTex = new CanvasTexture(makeLedPoolCanvas());
  textures.push(ledPoolTex);
  const ledPoolMat = new MeshBasicMaterial({
    map: ledPoolTex,
    color: 0xff3838,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    opacity: 0,
  });
  materials.push(ledPoolMat);
  const ledPool = new Mesh(ledPoolGeo, ledPoolMat);
  ledPool.rotation.x = -Math.PI / 2;
  ledPool.position.set(0, -1.03, 0.2);
  scene.add(ledPool);

  const wobbles = wobbleCountFor(spec);
  const critCapture =
    spec.master || spec.ball === "master" || spec.face === 20;
  const wobbleStartMs = BALL_THROW_MS + BALL_SETTLE_MS;
  const wobbleEndMs = wobbleStartMs + wobbles * BALL_WOBBLE_CYCLE_MS;
  const totalMs = wobbleEndMs + BALL_RESOLVE_MS;

  let disposed = false;
  let frame = 0;
  let resolved = false;
  let lastWobble = -1;
  let started = performance.now();

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    env3d.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
  renderer.domElement.addEventListener("webglcontextlost", dispose, {
    once: true,
  });

  let landedBounce1 = false;
  let landedBounce2 = false;
  const tick = (now: number) => {
    if (disposed) return;
    const elapsed = now - started;
    if (elapsed < BALL_THROW_MS) {
      // Arc drop & two bounces onto tabletop.
      const u = elapsed / BALL_THROW_MS;
      if (!landedBounce1 && u >= 0.62) {
        landedBounce1 = true;
        hapticBounce(0.88);
      }
      const bounce =
        u < 0.62
          ? Math.sin((u / 0.62) * Math.PI) * 1.45
          : Math.sin(((u - 0.62) / 0.38) * Math.PI) * 0.36;
      ball.position.y = bounce;
      ball.rotation.x = (1 - u) * Math.PI * 2;
      ball.rotation.z =
        critCapture && u > 0.28 && u < 0.58 ? Math.sin(u * 48) * 0.25 : 0;
      const s = 0.72 + u * 0.28;
      ball.scale.setScalar(s);
      shadow.scale.setScalar(Math.max(0.45, 1 - bounce * 0.22));
      shadowMat.opacity = Math.max(0.18, 0.58 - bounce * 0.2);
      ledPoolMat.opacity = 0;
    } else if (elapsed < wobbleStartMs) {
      if (!landedBounce2) {
        landedBounce2 = true;
        hapticBounce(0.48);
      }
      // Still anticipation beat on the tabletop before the first shake.
      ball.scale.setScalar(1);
      ball.position.set(0, 0, 0);
      ball.rotation.set(0, 0, 0);
      shadow.scale.setScalar(1);
      shadow.position.x = 0;
      shadowMat.opacity = 0.55;
      ledMat.emissiveIntensity = 0;
      ledLight.intensity = 0;
      ledPoolMat.opacity = 0;
    } else if (elapsed < wobbleEndMs) {
      ball.scale.setScalar(1);
      ball.position.y = 0;
      ball.rotation.x = 0;
      const wTime = elapsed - wobbleStartMs;
      const idx = Math.floor(wTime / BALL_WOBBLE_CYCLE_MS);
      const localMs = wTime % BALL_WOBBLE_CYCLE_MS;
      if (idx !== lastWobble) {
        lastWobble = idx;
        playSfx({ kind: "ball", step: "wobble", index: idx });
        hapticBounce(Math.min(1, 0.55 + idx * 0.18));
        const rect = container.getBoundingClientRect();
        flashLight({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          color: "#ff3838",
          intensity: 0.45,
          radius: 0.34,
          duration: BALL_SHAKE_MS,
        });
      }
      if (localMs < BALL_SHAKE_MS) {
        const u = localMs / BALL_SHAKE_MS;
        const dir = idx % 2 === 0 ? 1 : -1;
        const rock =
          Math.sin(u * Math.PI * 2) * Math.pow(1 - u, 0.7) * 0.44 * dir;
        ball.rotation.z = rock;
        ball.position.x = -rock * 0.45;
        // Red capture pulse on the center LED + tabletop light pool.
        const pulse = Math.sin(u * Math.PI);
        ledMat.emissive.setHex(0xff3838);
        ledMat.emissiveIntensity = pulse * 1.9;
        ledLight.color.setHex(0xff3838);
        ledLight.intensity = pulse * 1.3;
        ledPoolMat.color.setHex(0xff3838);
        ledPoolMat.opacity = pulse * 0.52;
        ledPool.position.x = ball.position.x;
        shadow.position.x = ball.position.x;
      } else {
        // Tense stillness between shakes (and before the final lock/break).
        ball.rotation.z = 0;
        ball.position.x = 0;
        shadow.position.x = 0;
        ledPool.position.x = 0;
        const fade = Math.max(0, 1 - (localMs - BALL_SHAKE_MS) / 140);
        ledMat.emissiveIntensity = fade * 0.4;
        ledLight.intensity = fade * 0.3;
        ledPoolMat.opacity = fade * 0.14;
      }
    } else {
      ball.position.x = 0;
      ball.rotation.x = 0;
      ledPool.position.x = 0;
      const u = Math.min(1, (elapsed - wobbleEndMs) / BALL_RESOLVE_MS);
      if (spec.caught) {
        ball.rotation.z = 0;
        // Emerald/gold lock click + glowing emerald halo under the ball!
        ledMat.emissive.setHex(0x4ade80);
        ledMat.emissiveIntensity = 1.7 * (1 - u * 0.35);
        ledLight.color.setHex(0x4ade80);
        ledLight.intensity = 1.5 * (1 - u * 0.5);
        ledPoolMat.color.setHex(0x4ade80);
        ledPoolMat.opacity = 0.65 * (1 - u * 0.4);
        const pop = 1 + Math.sin(u * Math.PI) * 0.08;
        ball.scale.setScalar(pop);
      } else {
        // Break free: top shell pops open & kicks upward.
        topShell.position.y = u * 0.75;
        topShell.rotation.z = u * 0.55;
        ledMat.emissive.setHex(0xff3030);
        ledMat.emissiveIntensity = 2.4;
        ledLight.color.setHex(0xff3030);
        ledLight.intensity = 2.0;
        ledPoolMat.color.setHex(0xff3030);
        ledPoolMat.opacity = 0.72 * (1 - u * 0.6);
      }
      if (!resolved && elapsed >= totalMs) {
        resolved = true;
        burstResult();
        onLanded();
      }
    }
    renderer.render(scene, camera);
    if (!resolved || elapsed < totalMs + 1400) {
      frame = requestAnimationFrame(tick);
    }
  };

  const burstResult = () => {
    const rect = container.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (spec.caught) {
      flashLight({
        x: cx,
        y: cy,
        color: "#6cf0a0",
        intensity: 1.1,
        radius: 0.56,
        duration: 580,
      });
      burst("shockwave", {
        x: cx,
        y: cy,
        count: 2,
        colors: ["#fff6d4", "#4ade80"],
      });
      burst("flare", {
        x: cx,
        y: cy,
        colors: ["#fff8dc", "#f5c84c", "#4ade80"],
      });
      burst("sparks", {
        x: cx,
        y: cy,
        count: 30,
        colors: ["#fff6d4", "#f5c84c", "#4ade80"],
        power: 0.48,
      });
    } else {
      flashLight({
        x: cx,
        y: cy,
        color: "#ff3830",
        intensity: 1.05,
        radius: 0.54,
        duration: 520,
      });
      burst("shockwave", {
        x: cx,
        y: cy,
        count: 1,
        colors: ["#ff6a52", "#ff3030"],
      });
      burst("smoke", {
        x: cx,
        y: cy,
        count: 10,
        colors: ["#f0d8d4", "#c8a8a8"],
        power: 0.35,
      });
      burst("shards", {
        x: cx,
        y: cy,
        count: 24,
        colors: ["#ff6a52", "#ff3030", "#fff0e8"],
        power: 0.52,
      });
    }
  };

  const resolveNow = () => {
    if (disposed || resolved) return;
    resolved = true;
    started = performance.now() - totalMs;
    ball.scale.setScalar(1);
    ball.position.set(0, 0, 0);
    ball.rotation.set(0, 0, 0);
    shadow.scale.setScalar(1);
    shadow.position.x = 0;
    shadowMat.opacity = 0.55;
    ledPool.position.x = 0;
    if (spec.caught) {
      ledMat.emissive.setHex(0x4ade80);
      ledMat.emissiveIntensity = 1.7;
      ledLight.color.setHex(0x4ade80);
      ledLight.intensity = 1.5;
      ledPoolMat.color.setHex(0x4ade80);
      ledPoolMat.opacity = 0.65;
    } else {
      topShell.position.y = 0.75;
      topShell.rotation.z = 0.55;
      ledMat.emissive.setHex(0xff3030);
      ledMat.emissiveIntensity = 2.4;
      ledLight.color.setHex(0xff3030);
      ledLight.intensity = 2.0;
      ledPoolMat.color.setHex(0xff3030);
      ledPoolMat.opacity = 0.72;
    }
    burstResult();
    renderer.render(scene, camera);
  };

  renderer.render(scene, camera);
  frame = requestAnimationFrame(tick);
  return { dispose, resolveNow };
}
