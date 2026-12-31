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
import { setTableTension, themeLightFor } from "../presentation/lighting";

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
  // Expose theme light rig colors on :root so cards, HUD, and CSS glare share
  // the exact same color temperature as the tabletop shader and 3D stage.
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--light-key", lightRig.key);
    root.setProperty("--light-rim", lightRig.rim);
    root.setProperty("--light-bounce", lightRig.bounce);
  }, [lightRig.key, lightRig.rim, lightRig.bounce]);

  const [bright, deep] = dragonColors(lair?.id);
  const rawBiomeArt = scene ? BIOME_TABLES[scene] : undefined;
  const biomeArt = rawBiomeArt ? orientedArt(rawBiomeArt, landscape) : undefined;
  const shaderSpec = tableShaderFor(effectiveScene, !!lair);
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
          <TableShader spec={shaderSpec} paused={hidden || idle} />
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
