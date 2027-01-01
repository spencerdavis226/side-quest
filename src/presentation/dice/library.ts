import {
  ACESFilmicToneMapping,
  DirectionalLight,
  MeshPhysicalMaterial,
  sRGBEncoding,
  Vector2,
  Vector3,
} from "three";
import DiceBox from "@3d-dice/dice-box-threejs";
import {
  dramaForRoll,
  installTrajectoryPlayback,
  type RollDrama,
} from "./trajectory";
import { installDiceSkin, resolveDiceFinish } from "./skin";
import { diceColors } from "./palette";
import { createThemeEnvironment } from "../stage/env3d";
import { playSfx } from "../audio";
import { tableShake } from "../juice";
import { flickerFactor, flashLight, getActiveLightRig } from "../lighting";
import { stillMotion } from "../motion";
import { subscribeTilt } from "../gyro";
import { haptic, hapticBounce } from "../../app/haptics";
import { impulseAmbient } from "../../components/AmbientCanvas";
import { burst } from "../../components/moments/particles";
import type { DicePalette } from "../../game/types";

/** Single upstream renderer, with a recorded physical throw and PBR
 * materials, painted in the run's colours when it has a starter or omen. */
export async function createDiceStage(selector: string, palette?: DicePalette) {
  const colors = diceColors(palette);
  const finish = resolveDiceFinish();
  const container = document.querySelector<HTMLElement>(selector)!;
  const shortSide = Math.min(container.clientWidth, container.clientHeight);
  const wide = container.clientWidth > container.clientHeight * 1.2;
  const scale =
    wide && shortSide < 460
      ? Math.min(114, Math.max(76, shortSide * 0.3))
      : Math.min(150, Math.max(90, shortSide * 0.34));
  const box = new DiceBox(selector, {
    sounds: false,
    shadows: false,
    baseScale: scale,
    strength: 1,
    gravity_multiplier: 360,
    light_intensity: 0.7,
    color_spotlight: 0xffedce,
    theme_customColorset: {
      // One colorset per palette, so the library's cache never mixes them.
      name: `Side Quest ${colors.body[1]} ${colors.metal[1]}`,
      foreground: colors.ink,
      background: colors.body[1],
      outline: "none",
      edge: colors.trim,
      texture: "none",
      material: "none",
    },
  });
  // Own resize/lifecycle here instead of upstream's unremovable listener.
  box.resizeWorld = () => {};
  let disposed = false;
  let shadowCanvas: HTMLCanvasElement | null = null;
  let repaintShadows = () => {};
  let env3d: ReturnType<typeof createThemeEnvironment> | null = null;
  let keyLightRef: DirectionalLight | null = null;
  let settleGlow: { dieIndex: number; color: string } | null = null;
  let flickerRaf = 0;
  let lastFlickerPaint = 0;
  const stopFlicker = () => {
    if (flickerRaf) {
      cancelAnimationFrame(flickerRaf);
      flickerRaf = 0;
    }
  };
  let unsubTilt: (() => void) | null = null;
  let release: () => void = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  const projectToScreen = (x: number, y: number, z: number) => {
    if (!box.camera) return null;
    const v = new Vector3(x, y, z).project(box.camera);
    const rect = container.getBoundingClientRect();
    return {
      x: rect.left + ((v.x + 1) * rect.width) / 2,
      y: rect.top + ((1 - v.y) * rect.height) / 2,
    };
  };

  const playback = installTrajectoryPlayback(
    box,
    () => repaintShadows(),
    (impact) => {
      const halfW = Math.max(1, container.clientWidth * 0.5);
      const pan = Math.max(-0.85, Math.min(0.85, impact.x / halfW));
      playSfx({
        kind: "dice",
        energy: impact.energy,
        hit: impact.hit,
        pan,
      });
      hapticBounce(
        impact.hit === "die"
          ? Math.min(1, impact.energy * 1.15)
          : impact.energy,
      );
      // Project impact point into screen space for tabletop dust/spark bursts & flash.
      if (impact.energy >= 0.32) {
        const pt = projectToScreen(impact.x, impact.y, Math.max(0, impact.z));
        if (pt) {
          impulseAmbient(
            pt.x,
            pt.y,
            (impact.x > 0 ? 1 : -1) * impact.energy * 95,
            -impact.energy * 70,
            210,
          );
          if (impact.energy >= 0.58) {
            flashLight({
              x: pt.x,
              y: pt.y,
              color: colors.metal[0],
              intensity: 0.32 + impact.energy * 0.34,
              radius: 0.28,
              duration: 280,
            });
          }
          if (impact.energy >= 0.78) {
            burst("shockwave", {
              x: pt.x,
              y: pt.y,
              count: 1,
              radius: 95,
              colors: [colors.metal[0]],
              layer: "under",
            });
          }
          if (impact.energy >= 0.42) {
            tableShake(0.8 + impact.energy * 2.2);
          }
          if (impact.hit === "die" || impact.energy >= 0.72) {
            burst("sparks", {
              x: pt.x,
              y: pt.y,
              count: Math.round(6 + impact.energy * 8),
              colors: [colors.ink, colors.metal[0], "#fff6dc"],
              power: 0.24 + impact.energy * 0.16,
            });
          } else if (impact.hit === "table") {
            burst("dust", {
              x: pt.x,
              y: pt.y,
              count: Math.round(3 + impact.energy * 4),
              colors: [colors.metal[0], "#e8d4b0"],
              power: 0.16,
            });
          }
        }
      }
    },
  );

  // Apply body parameters at creation on BOTH sides of upstream's pre-sim/replay.
  const spawn = box.spawnDice.bind(box);
  box.spawnDice = (...args: unknown[]) => {
    spawn(...args);
    const die = args[1] || box.diceList.at(-1);
    const body = (die as any)?.body;
    if (!body) return;
    body.linearDamping = 0.18;
    body.angularDamping = 0.18;
    body.sleepSpeedLimit = 12;
    body.sleepTimeLimit = 0.22;
  };
  const throwDice = box.startClickThrow.bind(box);
  box.startClickThrow = (notation: string) => {
    const result = throwDice(notation);
    // Throw from one screen edge toward the opposite half, with a little
    // separation and spin. All randomness here is trajectory only.
    const side = Math.random() < 0.5 ? -1 : 1;
    for (const [index, vector] of (result?.vectors ?? []).entries()) {
      if (wide) {
        // Landscape widescreen throw: stagger across the wider horizontal table
        // so 1-4 dice stay cleanly inside short phone landscape top/bottom walls.
        const row = index % 2 === 0 ? -1 : 1;
        vector.pos.x = side * container.clientWidth * (0.46 - index * 0.08);
        vector.pos.y = row * container.clientHeight * 0.22;
        vector.pos.z = scale * (2.0 + Math.random() * 0.6);
        vector.velocity.x =
          -side * container.clientWidth * (0.78 + Math.random() * 0.32);
        vector.velocity.y =
          -row * container.clientHeight * (0.35 + Math.random() * 0.25);
        vector.velocity.z = -80;
      } else {
        vector.pos.x = side * container.clientWidth * (0.57 - index * 0.11);
        vector.pos.y = -container.clientHeight * 0.45 + index * scale * 1.85;
        vector.pos.z = scale * (2.2 + Math.random() * 0.7);
        vector.velocity.x = -side * shortSide * (1.7 + Math.random() * 0.7);
        vector.velocity.y =
          container.clientHeight * (1.25 + Math.random() * 0.4);
        vector.velocity.z = -80;
      }
      vector.angle.x = 9 + Math.random() * 7;
      vector.angle.y = side * (10 + Math.random() * 8);
      vector.angle.z = Math.random() * 8 - 4;
    }
    return result;
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    playback.dispose();
    release();
    shadowCanvas?.remove();
    box.running = box.rolling = false;
    // Factory caches include the source geometry as well as face-swapped clones.
    const resources = new Set<any>();
    const collect = (object: any) => {
      if (object.geometry) resources.add(object.geometry);
      for (const material of [object.material].flat()) {
        if (!material) continue;
        resources.add(material);
        for (const value of Object.values(material))
          if (value && typeof value === "object" && "isTexture" in value)
            resources.add(value);
      }
    };
    box.scene.traverse(collect);
    for (const geometry of Object.values(box.DiceFactory.geometries))
      resources.add(geometry);
    for (const textures of Object.values(box.DiceFactory.materials_cache))
      for (const texture of Object.values(textures as object)) {
        if (texture?.dispose) resources.add(texture);
        if (texture?.pbrNormal?.dispose) resources.add(texture.pbrNormal);
        if (texture?.pbrMetal?.dispose) resources.add(texture.pbrMetal);
      }
    for (const resource of resources) resource.dispose();
    stopFlicker();
    keyLightRef = null;
    settleGlow = null;
    unsubTilt?.();
    unsubTilt = null;
    env3d?.dispose();
    env3d = null;
    if (box.renderer) {
      // Upstream's delayed clearDice paint must be harmless after dismissal.
      box.renderer.render = () => {};
      box.renderer.dispose();
      box.renderer.forceContextLoss();
      box.renderer.domElement.remove();
    }
  };
  const startSettledFlicker = () => {
    stopFlicker();
    if (disposed || stillMotion()) return;
    const amp = getActiveLightRig().flicker;
    if (amp <= 0.04) return;
    lastFlickerPaint = 0;
    const step = (now: number) => {
      if (disposed || box.rolling || !box.diceList.length) {
        flickerRaf = 0;
        return;
      }
      if (!document.hidden && keyLightRef && now - lastFlickerPaint >= 42) {
        lastFlickerPaint = now;
        keyLightRef.intensity = 1.38 * flickerFactor(now / 1000, amp);
        box.renderer.render(box.scene, box.camera);
      }
      flickerRaf = requestAnimationFrame(step);
    };
    flickerRaf = requestAnimationFrame(step);
  };
  try {
    await document.fonts.load('700 32px "Source Serif 4 Title"');
    await box.initialize();
    // Upgrade renderer & scene to theme-matched PBR studio lighting.
    box.renderer.outputEncoding = sRGBEncoding;
    box.renderer.toneMapping = ACESFilmicToneMapping;
    box.renderer.toneMappingExposure = 1.04;
    env3d = createThemeEnvironment(box.renderer);
    box.scene.environment = env3d.texture;
    const keyLight = new DirectionalLight(env3d.palette.key, 1.38);
    keyLightRef = keyLight;
    keyLight.position.set(-220, 260, 420);
    box.scene.add(keyLight);
    const rimLight = new DirectionalLight(env3d.palette.rim, 0.58);
    rimLight.position.set(240, -180, 260);
    box.scene.add(rimLight);
    // Live gyro/pointer tilt shifts the 3D key light so settled dice gleam as you tilt.
    unsubTilt = subscribeTilt(({ nx, ny }) => {
      if (disposed) return;
      keyLight.position.set(-220 + nx * 180, 260 - ny * 160, 420);
      if (!box.rolling && box.diceList.length) {
        box.renderer.render(box.scene, box.camera);
      }
    });

    box.camera.position.set(
      box.cameraHeight.far * 0.1,
      -box.cameraHeight.far * 0.12,
      box.cameraHeight.far,
    );
    box.camera.lookAt(0, 0, 0);
    box.camera.updateMatrixWorld();
    installDiceSkin(box.DiceFactory, colors);
    const materials = box.DiceFactory.createMaterials.bind(box.DiceFactory);
    box.DiceFactory.createMaterials = (...args: unknown[]) => {
      const result = materials(...args);
      const textures = box.DiceFactory.materials_cache[
        Object.keys(box.DiceFactory.materials_cache).at(-1) ?? ""
      ];
      return result.map((material: any, index: number) => {
        const isBevel = index === 0;
        const map = material.map;
        if (map) map.encoding = sRGBEncoding;
        const cachedTex = textures?.[index];
        const pbr = new MeshPhysicalMaterial({
          map,
          normalMap: cachedTex?.pbrNormal ?? null,
          normalScale: new Vector2(0.85, 0.85),
          metalnessMap: cachedTex?.pbrMetal ?? null,
          metalness: isBevel ? 0.92 : finish.metalness,
          roughness: isBevel ? 0.26 : finish.roughness,
          clearcoat: isBevel ? 0.35 : finish.clearcoat,
          clearcoatRoughness: isBevel ? 0.28 : finish.clearcoatRoughness,
          envMapIntensity: finish.envMapIntensity,
          transparent: false,
          depthTest: true,
          depthWrite: true,
        });
        material.dispose?.();
        return pbr;
      });
    };
    box.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    box.renderer.setSize(container.clientWidth, container.clientHeight);
    // Slightly inset boundaries leave room for the perspective and die radius.
    for (const name of ["leftWall", "rightWall"])
      box.box_body[name].position.x *= 0.89;
    for (const name of ["topWall", "bottomWall"])
      box.box_body[name].position.y *= 0.91;
    for (const contact of box.world.contactmaterials) {
      const wall = contact.restitution > 0.8;
      contact.restitution = wall ? 0.55 : 0.32;
      contact.friction = wall ? 0.35 : 0.68;
    }
    box.desk.visible = false;
    const context = (shadowCanvas =
      document.createElement("canvas")).getContext("2d");
    shadowCanvas.className = "dice-shadow-layer";
    const ratio = Math.min(devicePixelRatio, 2);
    shadowCanvas.width = Math.round(container.clientWidth * ratio);
    shadowCanvas.height = Math.round(container.clientHeight * ratio);
    container.insertBefore(shadowCanvas, container.firstChild);
    repaintShadows = () => {
      if (disposed || !context || !shadowCanvas) return;
      if (keyLightRef && !stillMotion()) {
        keyLightRef.intensity =
          1.38 *
          flickerFactor(performance.now() / 1000, getActiveLightRig().flicker);
      }
      const { width, height } = shadowCanvas;
      context.clearRect(0, 0, width, height);
      let glowCenter: { cx: number; cy: number; spread: number } | null = null;
      for (let i = 0; i < box.diceList.length; i++) {
        const die = box.diceList[i];
        if (!die.geometry.boundingSphere) die.geometry.computeBoundingSphere();
        const radius = die.geometry.boundingSphere.radius;
        const ground = die.position.clone();
        ground.z = 0;
        const center = ground.clone().project(box.camera);
        ground.x += radius;
        const edge = ground.project(box.camera);
        const lift = Math.max(0, die.position.z - radius * 0.6);
        const cx = (center.x * 0.5 + 0.5) * width + lift * 0.14;
        const cy = (1 - (center.y * 0.5 + 0.5)) * height + lift * 0.18;
        const spread =
          Math.abs(edge.x - center.x) * width * 0.54 * (1 + lift / 600);
        if (!(spread > 0)) continue;
        if (settleGlow && i === settleGlow.dieIndex) {
          glowCenter = { cx, cy, spread };
        }
        const opacity = Math.max(0.08, 0.46 - lift / 650);
        const gradient = context.createRadialGradient(
          cx,
          cy,
          0,
          cx,
          cy,
          spread,
        );
        gradient.addColorStop(0, `rgba(14,8,3,${opacity})`);
        gradient.addColorStop(0.5, `rgba(14,8,3,${opacity * 0.55})`);
        gradient.addColorStop(1, "rgba(14,8,3,0)");
        context.fillStyle = gradient;
        context.fillRect(cx - spread, cy - spread, spread * 2, spread * 2);
      }
      if (settleGlow && glowCenter) {
        const r = glowCenter.spread * 1.85;
        context.globalCompositeOperation = "lighter";
        const g = context.createRadialGradient(
          glowCenter.cx,
          glowCenter.cy,
          0,
          glowCenter.cx,
          glowCenter.cy,
          r,
        );
        g.addColorStop(0, settleGlow.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        context.fillStyle = g;
        context.fillRect(glowCenter.cx - r, glowCenter.cy - r, r * 2, r * 2);
        context.globalCompositeOperation = "source-over";
      }
    };
    box.renderer.domElement.addEventListener("webglcontextlost", dispose, {
      once: true,
    });
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    async roll(
      sides: number,
      values: readonly number[],
      drama: RollDrama | null = dramaForRoll(sides, values),
    ) {
      stopFlicker();
      settleGlow = null;
      // Upstream fixes the face before recorded playback begins. Finishing the
      // throw changes only its clock, never its trajectory or saved outcome.
      playback.setDrama(drama);
      box.DiceFactory.baseScale = scale * (values.length > 2 ? 0.8 : 1);
      const result = await Promise.race([
        box.roll(`${values.length}d${sides}@${values.join(",")}`),
        released,
        playback.failure,
      ]);
      if (disposed || !result) throw new Error("Dice stage disposed");
      const actual = box.diceList.map((die: any) => die.getFaceValue().value);
      if (actual.join(",") !== values.join(","))
        throw new Error("Dice rendered face mismatch");
      container.dataset.faceValues = actual.join(",");
      // Spotlight shockwave, flare & spark ring at the landed die on dramatic rolls,
      // and a crisp tactile settle click on every ordinary roll.
      if (!drama) {
        haptic("select");
      }
      if (drama && box.diceList[0]) {
        haptic(
          drama === "crit"
            ? "fanfare"
            : drama === "fumble"
              ? "error"
              : "success",
        );
        const pt = projectToScreen(
          box.diceList[0].position.x,
          box.diceList[0].position.y,
          box.diceList[0].position.z,
        );
        if (pt) {
          const isFumble = drama === "fumble";
          const burstColors = isFumble
            ? ["#ff6a52", "#d7382d", "#ffae92"]
            : ["#fff6d4", "#f5c84c", "#e6a832"];
          settleGlow = {
            dieIndex: 0,
            color: isFumble
              ? "rgba(255,66,52,0.42)"
              : "rgba(255,224,112,0.42)",
          };
          repaintShadows();
          flashLight({
            x: pt.x,
            y: pt.y,
            color: isFumble ? "#ff3e30" : "#ffe272",
            intensity: drama === "crit" ? 1.25 : 0.9,
            radius: 0.54,
            duration: 620,
          });
          burst("shockwave", {
            x: pt.x,
            y: pt.y,
            count: 1,
            radius: drama === "crit" ? 190 : 140,
            colors: burstColors,
            layer: "under",
          });
          burst("shockwave", {
            x: pt.x,
            y: pt.y,
            count: drama === "crit" ? 2 : 1,
            colors: burstColors,
          });
          if (!isFumble) {
            burst("flare", {
              x: pt.x,
              y: pt.y,
              colors: burstColors,
            });
          }
          burst("sparks", {
            x: pt.x,
            y: pt.y,
            count: drama === "crit" ? 36 : 24,
            colors: burstColors,
            power: drama === "crit" ? 0.56 : 0.4,
          });
        }
      }
      startSettledFlicker();
      // Project actual mesh vertices for cross-viewport visibility verification.
      container.dataset.landedBounds = JSON.stringify(
        box.diceList.map((die: any) => {
          die.updateMatrixWorld();
          const positions = die.geometry.getAttribute("position");
          const point = die.position.clone();
          const bounds = [Infinity, Infinity, -Infinity, -Infinity];
          for (let i = 0; i < positions.count; i++) {
            point
              .fromBufferAttribute(positions, i)
              .applyMatrix4(die.matrixWorld)
              .project(box.camera);
            const x = ((point.x + 1) * container.clientWidth) / 2;
            const y = ((1 - point.y) * container.clientHeight) / 2;
            bounds[0] = Math.min(bounds[0], x);
            bounds[1] = Math.min(bounds[1], y);
            bounds[2] = Math.max(bounds[2], x);
            bounds[3] = Math.max(bounds[3], y);
          }
          return bounds;
        }),
      );
      return actual as number[];
    },
    /** Fade the dice from index `from` on (a type edge's dropped attempt,
     * 2026-10-25) to a ghost of themselves over a quarter second, after
     * they have landed. Display only: the faces stay as rolled. */
    dim(from: number) {
      const faded: any[] = [];
      for (const die of box.diceList.slice(from)) {
        const list = Array.isArray(die.material)
          ? die.material
          : [die.material];
        const clones = list.map((m: any) => {
          const c = m.clone();
          c.transparent = true;
          c.depthWrite = false;
          return c;
        });
        die.material = Array.isArray(die.material) ? clones : clones[0];
        faded.push(...clones);
      }
      if (!faded.length) return;
      const start = performance.now();
      const step = (now: number) => {
        if (disposed) return;
        const t = Math.min(1, (now - start) / 240);
        for (const m of faded) m.opacity = 1 - 0.8 * t;
        box.renderer.render(box.scene, box.camera);
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    finish: playback.finish,
    dispose,
  };
}
