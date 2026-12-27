import {
  ACESFilmicToneMapping,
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
  PMREMGenerator,
  PointLight,
  Scene,
  SphereGeometry,
  sRGBEncoding,
  type Texture,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { playSfx } from "../audio";
import { burst } from "../../components/moments/particles";

export type BallKind = "poke" | "great" | "ultra" | "master";

export interface BallThrowSpec {
  face: number;
  need: number;
  caught: boolean;
  ball?: "great" | "ultra" | "master";
  master?: boolean;
}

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

function makeTopTexture(kind: BallKind): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  if (kind === "great") {
    g.fillStyle = "#1c6bd6";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#e03038";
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
    g.fillStyle = "#22262e";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#f2c438";
    // Golden H-band across the top dome.
    g.fillRect(190, 0, 34, 256);
    g.fillRect(288, 0, 34, 256);
    g.fillRect(190, 62, 132, 34);
  } else if (kind === "master") {
    g.fillStyle = "#692ea8";
    g.fillRect(0, 0, 512, 256);
    // Magenta shoulder arcs + white M crest.
    g.fillStyle = "#d93b96";
    g.beginPath();
    g.ellipse(130, 140, 54, 40, -0.35, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(382, 140, 54, 40, 0.35, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f8f4ff";
    g.font = "900 92px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("M", 256, 152);
  } else {
    g.fillStyle = "#d92b2b";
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

/** Mount a lazy 3D PBR Poké Ball capture sequence inside `container`.
 * Calls `onLanded` once the wobbles resolve (lock or break-free). */
export function mountBallStage(
  container: HTMLElement,
  spec: BallThrowSpec,
  onLanded: () => void,
): { dispose(): void } | null {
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
  renderer.toneMappingExposure = 1.04;
  renderer.domElement.className = "ball-3d-canvas";
  container.append(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;

  const camera = new PerspectiveCamera(32, width / height, 0.1, 30);
  camera.position.set(0, 0.45, 5.2);
  camera.lookAt(0, 0, 0);

  scene.add(new AmbientLight(0xffffff, 0.25));
  const key = new DirectionalLight(0xfff4de, 2.0);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const rim = new DirectionalLight(0xbcd8ff, 0.85);
  rim.position.set(4, -2, 3);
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
    roughness: 0.16,
    metalness: kind === "master" || kind === "ultra" ? 0.28 : 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.05,
  });
  const botMat = new MeshPhysicalMaterial({
    color: 0xf4f3ee,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.95,
  });
  const bandMat = new MeshPhysicalMaterial({
    color: 0x16181d,
    roughness: 0.55,
    metalness: 0.2,
  });
  const ledMat = new MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.2,
    metalness: 0.1,
    clearcoat: 0.8,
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

  const wobbles = wobbleCountFor(spec);
  const critCapture =
    spec.master || spec.ball === "master" || spec.face === 20;
  const throwMs = 560;
  const wobbleMs = 540;
  const totalMs = throwMs + wobbles * wobbleMs + 260;

  let disposed = false;
  let frame = 0;
  let resolved = false;
  let lastWobble = -1;
  const started = performance.now();

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    environment.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
  renderer.domElement.addEventListener("webglcontextlost", dispose, {
    once: true,
  });

  const tick = (now: number) => {
    if (disposed) return;
    const elapsed = now - started;
    if (elapsed < throwMs) {
      // Arc drop & bounce onto tabletop.
      const u = elapsed / throwMs;
      const bounce =
        u < 0.65
          ? Math.sin((u / 0.65) * Math.PI) * 1.45
          : Math.sin(((u - 0.65) / 0.35) * Math.PI) * 0.38;
      ball.position.y = bounce;
      ball.rotation.x = (1 - u) * Math.PI * 2;
      ball.rotation.z = critCapture && u > 0.3 && u < 0.6
        ? Math.sin(u * 48) * 0.25
        : 0;
      const s = 0.72 + u * 0.28;
      ball.scale.setScalar(s);
      shadow.scale.setScalar(Math.max(0.45, 1 - bounce * 0.22));
      shadowMat.opacity = Math.max(0.18, 0.58 - bounce * 0.2);
    } else if (elapsed < throwMs + wobbles * wobbleMs) {
      ball.scale.setScalar(1);
      ball.position.y = 0;
      ball.rotation.x = 0;
      const wTime = elapsed - throwMs;
      const idx = Math.floor(wTime / wobbleMs);
      const u = (wTime % wobbleMs) / wobbleMs;
      if (idx !== lastWobble) {
        lastWobble = idx;
        playSfx({ kind: "ball", step: "wobble", index: idx });
      }
      const dir = idx % 2 === 0 ? 1 : -1;
      const rock = Math.sin(u * Math.PI * 2) * Math.pow(1 - u, 0.7) * 0.42 * dir;
      ball.rotation.z = rock;
      ball.position.x = -rock * 0.45;
      // Red capture pulse on the center LED during each wobble.
      const pulse = Math.sin(u * Math.PI);
      ledMat.emissive.setHex(0xff3838);
      ledMat.emissiveIntensity = pulse * 1.8;
      ledLight.color.setHex(0xff3838);
      ledLight.intensity = pulse * 1.4;
      shadow.position.x = ball.position.x;
    } else {
      ball.position.x = 0;
      ball.rotation.x = 0;
      const u = Math.min(1, (elapsed - (throwMs + wobbles * wobbleMs)) / 260);
      if (spec.caught) {
        ball.rotation.z = 0;
        // Emerald/gold lock click!
        ledMat.emissive.setHex(0x4ade80);
        ledMat.emissiveIntensity = 1.6 * (1 - u * 0.35);
        ledLight.color.setHex(0x4ade80);
        ledLight.intensity = 1.6 * (1 - u * 0.5);
        const pop = 1 + Math.sin(u * Math.PI) * 0.08;
        ball.scale.setScalar(pop);
      } else {
        // Break free: top shell pops open & kicks upward.
        topShell.position.y = u * 0.75;
        topShell.rotation.z = u * 0.55;
        ledMat.emissive.setHex(0xff3030);
        ledMat.emissiveIntensity = 2.4;
        ledLight.color.setHex(0xff3030);
        ledLight.intensity = 2.2;
      }
      if (!resolved && elapsed >= totalMs) {
        resolved = true;
        const rect = container.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        if (spec.caught) {
          burst("sparks", {
            x: cx,
            y: cy,
            count: 26,
            colors: ["#fff6d4", "#f5c84c", "#4ade80"],
            power: 0.45,
          });
        } else {
          burst("shards", {
            x: cx,
            y: cy,
            count: 22,
            colors: ["#ff6a52", "#ff3030", "#fff0e8"],
            power: 0.5,
          });
        }
        onLanded();
      }
    }
    renderer.render(scene, camera);
    if (!resolved || elapsed < totalMs + 1400) {
      frame = requestAnimationFrame(tick);
    }
  };

  renderer.render(scene, camera);
  frame = requestAnimationFrame(tick);
  return { dispose };
}
