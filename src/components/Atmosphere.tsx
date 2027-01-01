import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react";
import { dragonColors } from "../presentation/dragon-colors";
import {
  isLandscapeViewport,
  LANDSCAPE_QUERY,
  orientedArt,
} from "../presentation/frame-surfaces";
import { asset } from "../presentation/theme";
import { AmbientCanvas, ForegroundBokeh } from "./AmbientCanvas";
import type { lairScene } from "./crawlTheme";
import { tableShaderFor } from "../presentation/stage/scenes";
import {
  propLightsFor,
  setActiveLightScene,
  setTableTension,
  themeLightFor,
} from "../presentation/lighting";
import {
  getLiveTableGeometry,
  projectTableUvToScreen,
} from "../presentation/table-pin";

const CANOPY_SHADOW_SCENES = new Set([
  "spring",
  "forest",
  "ancient-temple",
  "league-route",
]);
const HEARTH_SHADOW_SCENES = new Set([
  "tavern",
  "dragonhold",
  "cabin",
  "autumn",
  "mines",
  "fire",
  "lair",
  "inn",
]);
const SPOTLIGHT_SHADOW_SCENES = new Set([
  "speakeasy",
  "vip",
  "championship-gold",
  "league-champion",
  "shadow-syndicate",
  "gilded-crusade",
]);

function shadowKindFor(
  scene: string,
): "canopy" | "hearth" | "spotlight" | "calm" {
  if (CANOPY_SHADOW_SCENES.has(scene)) return "canopy";
  if (HEARTH_SHADOW_SCENES.has(scene)) return "hearth";
  if (SPOTLIGHT_SHADOW_SCENES.has(scene)) return "spotlight";
  return "calm";
}

/** Painted biome & League-stage tabletop surfaces (Phase 9): dissolved over the
 * base mode table whenever a crawl travels into a new region or arena stage. */
const BIOME_TABLES: Readonly<Record<string, string>> = {
  forest: "art/tables/biome-forest.webp",
  marsh: "art/tables/biome-forest.webp",
  mines: "art/tables/biome-mines.webp",
  crypt: "art/tables/biome-crypt.webp",
  tower: "art/tables/biome-tower.webp",
  hidden: "art/tables/biome-tower.webp",
  frost: "art/tables/biome-frost.webp",
  fire: "art/tables/biome-fire.webp",
  lair: "art/tables/biome-fire.webp",
  coast: "art/tables/biome-coast.webp",
  inn: "art/table.webp",
  "league-route": "art/tables/league-route.webp",
  "league-champion": "art/tables/league-champion.webp",
};

/** The backdrop couldn't load (offline before it was cached). */
const NoBackdrop = () => <></>;
const LairBackdrop = lazy(() =>
  import("./LairBackdrop").catch(() => ({ default: NoBackdrop })),
);
const TableShader = lazy(() =>
  import("./TableShader").catch(() => ({ default: NoBackdrop })),
);

/** After this long without a tap the table goes still (owner, 2026-10-18). */
export const IDLE_MS = 60_000;

/** The table's backdrop. `scene` (The Quest, 2026-10-31) recolours the
 * same glow and motes for the place the run has reached (theme.css,
 * `[data-scene]`): snow on the Frozen Pass, bubbles in the Marsh, stars
 * over the Wizard's Tower. Its glow fades in when the scene changes. */
export function Atmosphere({
  hidden,
  scene,
  tableTheme,
  tension = 0,
  lair,
}: {
  hidden: boolean;
  scene?: string;
  /** Active tabletop theme id (e.g. "dragonhold", "ancient-temple", "tavern"). */
  tableTheme?: string;
  /** Dramatic chiaroscuro lighting tension (0..1) from current game state. */
  tension?: number;
  /** The dragon battle in play (The Quest 2.1): its lair, living. */
  lair?: ReturnType<typeof lairScene>;
}) {
  const idle = useIdle(IDLE_MS);
  const [landscape, setLandscape] = useState(isLandscapeViewport);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mql = matchMedia(LANDSCAPE_QUERY);
    const update = () => setLandscape(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  const effectiveScene = scene ?? tableTheme ?? "tavern";
  const lightRig = themeLightFor(scene, tableTheme);
  useEffect(() => {
    setTableTension(tension);
  }, [tension]);
  // Expose theme light rig colors & primary prop lamp anchor on :root so cards,
  // CSS firelight/candle halos, foil, and 3D stages share one lighting source.
  useEffect(() => {
    setActiveLightScene(scene, tableTheme);
    const root = document.documentElement.style;
    root.setProperty("--light-key", lightRig.key);
    root.setProperty("--light-rim", lightRig.rim);
    root.setProperty("--light-bounce", lightRig.bounce);
    root.setProperty("--light-flicker", lightRig.flicker.toFixed(3));
    const syncLamp = () => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const land = vw > vh * 1.2;
      const anchor = propLightsFor(effectiveScene, tableTheme, land)[0];
      const pt = projectTableUvToScreen(
        anchor.u,
        anchor.yTop,
        getLiveTableGeometry(),
        vw,
        vh,
      );
      root.setProperty("--lamp-x", `${((pt.x / vw) * 100).toFixed(1)}%`);
      root.setProperty("--lamp-y", `${((pt.y / vh) * 100).toFixed(1)}%`);
    };
    syncLamp();
    window.addEventListener("resize", syncLamp, { passive: true });
    return () => window.removeEventListener("resize", syncLamp);
  }, [
    scene,
    tableTheme,
    effectiveScene,
    landscape,
    lightRig.key,
    lightRig.rim,
    lightRig.bounce,
    lightRig.flicker,
  ]);

  const [bright, deep] = dragonColors(lair?.id);
  const rawBiomeArt = scene ? BIOME_TABLES[scene] : undefined;
  const biomeArt = rawBiomeArt ? orientedArt(rawBiomeArt, landscape) : undefined;
  const shaderSpec = tableShaderFor(effectiveScene, !!lair);
  const shadowKind = shadowKindFor(effectiveScene);
  const tensionStyle = {
    "--table-tension": tension.toFixed(2),
  } as CSSProperties;
  return (
    <div
      className={`atmosphere${hidden ? " suspended" : ""}${idle ? " idle" : ""}`}
      data-scene={scene}
      style={tensionStyle}
      aria-hidden="true"
    >
      {biomeArt && (
        <div
          className="biome-surface"
          key={biomeArt}
          style={{ backgroundImage: `url("${asset(biomeArt)}")` }}
        />
      )}
      <div className="scene-light" key={scene ?? "table"}>
        <div className="firelight" />
        <div className="candle" />
      </div>
      <div className={`table-shadow shadow-${shadowKind}`} />
      <div className="tension-spotlight" />
      {lair ? (
        <Suspense fallback={null}>
          <LairBackdrop
            scene={lair.scene}
            bright={bright}
            deep={deep}
            enraged={lair.enraged}
            paused={hidden || idle}
          />
        </Suspense>
      ) : shaderSpec ? (
        <Suspense fallback={null}>
          <TableShader
            spec={shaderSpec}
            paused={hidden || idle}
            sceneKey={effectiveScene}
            tableTheme={tableTheme}
          />
        </Suspense>
      ) : null}
      <AmbientCanvas scene={effectiveScene} paused={hidden || idle} />
      <ForegroundBokeh
        scene={effectiveScene}
        paused={hidden || idle}
        dimmed={hidden}
      />
    </div>
  );
}

/** True once `ms` pass without a tap or a key; the next one clears it. A
 * game left on the table for hours keeps the screen awake, so its backdrop
 * should not keep redrawing it. */
export function useIdle(ms: number) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let id = window.setTimeout(() => setIdle(true), ms);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(id);
      id = window.setTimeout(() => setIdle(true), ms);
    };
    window.addEventListener("pointerdown", wake, { capture: true, passive: true });
    window.addEventListener("keydown", wake, { capture: true, passive: true });
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pointerdown", wake, true);
      window.removeEventListener("keydown", wake, true);
    };
  }, [ms]);
  return idle;
}
