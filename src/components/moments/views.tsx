import "../../presentation/moments.css";
import { DragonEye } from "./DragonEye";
import { questArt } from "../../presentation/quest-art.generated";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { dragonColors, dragonStyle } from "../../presentation/dragon-colors";
import { createPortal } from "react-dom";
import type { Moment } from "./detect";
import {
  burst,
  clearParticles,
  stream,
  type Preset,
  type BurstOptions,
} from "./particles";
import { flyTo, flyTarget } from "./fly";
import { flashLight } from "../../presentation/lighting";
import { reducedMotion } from "../../presentation/motion";
import {
  pokemonTypes,
  type PokemonType,
} from "../../presentation/pokemon-types";
import { asset } from "../../presentation/theme";
import { TypeMark } from "../LeagueMarks";
import { CrawlIcon } from "../Crawl";
import { QUEST_MAP, crawlTheme } from "../crawlTheme";
import { QuestMap } from "../QuestMap";
import RivalMedal, { RIVAL_COLOURS, rivalVars } from "../RivalMedal";
import { classMark } from "../classMark";
import { allyMark } from "../allyMark";

function streamToChip(
  source: Element | null,
  target: string,
  colors: string[],
  duration: number,
) {
  const dest = flyTarget(target);
  if (!source || !dest) return;
  const r = source.getBoundingClientRect();
  if (!r.width) return;
  stream({
    fromX: r.left + r.width / 2,
    fromY: r.top + r.height / 2,
    toX: dest.x,
    toY: dest.y,
    count: 10,
    colors,
    duration,
    onArrive: () => {
      flashLight({
        x: dest.x,
        y: dest.y,
        color: colors[0],
        intensity: 0.72,
        radius: 0.28,
        duration: 320,
      });
      burst("sparks", {
        x: dest.x,
        y: dest.y,
        count: 10,
        colors,
        power: 0.24,
      });
    },
  });
}

function convergeStreams(targetEl: Element | null, colors: string[]) {
  const r = targetEl?.getBoundingClientRect();
  const toX = r && r.width ? r.left + r.width / 2 : window.innerWidth / 2;
  const toY = r && r.height ? r.top + r.height / 2 : window.innerHeight / 2;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const corners = [
    [w * 0.08, h * 0.14],
    [w * 0.92, h * 0.14],
    [w * 0.08, h * 0.86],
    [w * 0.92, h * 0.86],
  ];
  for (const [fromX, fromY] of corners) {
    stream({ fromX, fromY, toX, toY, count: 5, colors, duration: 0.56 });
  }
}

// The moments themselves (2026-11-01; styles in `presentation/moments.css`).
// A lazy chunk: the director (`Director.tsx`) loads it when a game starts.
// Each view is one choreographed beat over the table: its CSS carries the
// motion, a timeline here fires the particles and the fly-ins, and the
// stage ends it (or a tap does). Reduced Motion shows a still caption that
// fades instead. Every view is `aria-hidden`; the director reads its words.

type Props = {
  moment: Moment;
  scale: number;
  onDone: () => void;
  /** Moments queued behind this one (a still plaque shortens for them). */
  waiting?: number;
};

/** Each moment's length at full speed, in ms. */
const LENGTH: Record<Moment["kind"], number> = {
  natural: 1700,
  evolution: 5400,
  entrance: 2700,
  clash: 2600,
  sendin: 1350,
  omen: 2600,
  badge: 2100,
  loot: 1500,
  milestone: 2400,
  faint: 3000,
  join: 2900,
  jinx: 3600,
  doubles: 1300,
  door: 2600,
  press: 1300,
  thread: 2100,
  dragonmove: 1500,
  swing: 1100,
  enraged: 2500,
  wanted: 3500,
  shadow: 1500,
  lore: 2500,
  ally: 2500,
  fallen: 3000,
  map: 2500,
  road: 2000,
  echo: 2000,
  hidden: 1500,
  deed: 1200,
  rival: 3000,
  rivalfly: 1000,
};
/** The rival's beats run their own lengths (Rivals Phase 5). */
const RIVAL_BEAT = { enter: 3000, redo: 1500, betrayal: 2800 } as const;
/** A lifted jinx reads less than a laid one: only its name burns away. */
const LIFTED = 2000;

export default function MomentView({
  moment,
  scale,
  onDone,
  waiting = 0,
}: Props) {
  const [still] = useState(reducedMotion);
  if (still)
    return <Still moment={moment} onDone={onDone} hurry={waiting > 0} />;
  switch (moment.kind) {
    case "natural":
      return <Natural m={moment} scale={scale} onDone={onDone} />;
    case "evolution":
      return moment.league ? (
        <Evolution m={moment} scale={scale} onDone={onDone} />
      ) : (
        <LevelUp m={moment} scale={scale} onDone={onDone} />
      );
    case "entrance":
      return <Entrance m={moment} scale={scale} onDone={onDone} />;
    case "clash":
      return <Clash m={moment} scale={scale} onDone={onDone} />;
    case "sendin":
      return <SendIn m={moment} scale={scale} onDone={onDone} />;
    case "omen":
      return <Omen m={moment} scale={scale} onDone={onDone} />;
    case "badge":
      return <Badge m={moment} scale={scale} onDone={onDone} />;
    case "loot":
      return <LootFound m={moment} scale={scale} onDone={onDone} />;
    case "milestone":
      return <Milestone m={moment} scale={scale} onDone={onDone} />;
    case "faint":
      return <Faint m={moment} scale={scale} onDone={onDone} />;
    case "join":
      return <Join m={moment} scale={scale} onDone={onDone} />;
    case "dragonmove":
      return <DragonMoveSlam m={moment} scale={scale} onDone={onDone} />;
    case "enraged":
      return <Enraged m={moment} scale={scale} onDone={onDone} />;
    case "swing":
      return <Swing m={moment} scale={scale} onDone={onDone} />;
    case "wanted":
      return <Wanted m={moment} scale={scale} onDone={onDone} />;
    case "shadow":
      return <Shadow m={moment} scale={scale} onDone={onDone} />;
    case "lore":
      return <LoreFound m={moment} scale={scale} onDone={onDone} />;
    case "ally":
      return <AllyJoins m={moment} scale={scale} onDone={onDone} />;
    case "fallen":
      return <Fallen m={moment} scale={scale} onDone={onDone} />;
    case "map":
      return <MapOpens m={moment} scale={scale} onDone={onDone} />;
    case "road":
      return <RoadSoFar m={moment} scale={scale} onDone={onDone} />;
    case "echo":
      return <Echo m={moment} scale={scale} onDone={onDone} />;
    case "hidden":
      return <HiddenResult m={moment} scale={scale} onDone={onDone} />;
    case "deed":
      return <Remembered m={moment} scale={scale} onDone={onDone} />;
    case "doubles":
      return <Doubles m={moment} scale={scale} onDone={onDone} />;
    case "door":
      return <Door m={moment} scale={scale} onDone={onDone} />;
    case "press":
      return <Press m={moment} scale={scale} onDone={onDone} />;
    case "thread":
      return <Thread m={moment} scale={scale} onDone={onDone} />;
    case "rival":
      return moment.beat === "enter" ? (
        <RivalEnter m={moment} scale={scale} onDone={onDone} />
      ) : moment.beat === "redo" ? (
        <RivalRedo m={moment} scale={scale} onDone={onDone} />
      ) : (
        <RivalBetrayal m={moment} scale={scale} onDone={onDone} />
      );
    case "rivalfly":
      return <RivalFly m={moment} scale={scale} onDone={onDone} />;
    case "jinx":
      return moment.lifted ? (
        <JinxLifted m={moment} scale={scale} onDone={onDone} />
      ) : (
        <JinxLaid m={moment} scale={scale} onDone={onDone} />
      );
  }
}

type Of<K extends Moment["kind"]> = Extract<Moment, { kind: K }>;
type ViewProps<K extends Moment["kind"]> = {
  m: Of<K>;
  scale: number;
  onDone: () => void;
};

/** A type's colours as CSS variables, `--<name>` and `--<name>-deep`. */
function typeVars(name: string, type?: PokemonType, fallback = "normal") {
  const t = pokemonTypes[(type ?? fallback) as PokemonType];
  return { [`--${name}`]: t.light, [`--${name}-deep`]: t.deep };
}

/** Run each `[ms, fn]` once, at its time scaled; a skip cancels the rest. */
function useTimeline(steps: [number, () => void][], scale: number) {
  const ref = useRef(steps);
  useEffect(() => {
    const ids = ref.current.map(([at, fn]) => setTimeout(fn, at * scale));
    return () => ids.forEach(clearTimeout);
  }, [scale]);
}

/** Particles centred on an element (or the screen's middle). */
function at(
  el: Element | null | undefined,
  preset: Preset,
  o: BurstOptions = {},
) {
  const r = el?.getBoundingClientRect();
  burst(preset, {
    ...(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : {}),
    ...o,
  });
}

/** The click that follows a skipping tap must not land on whatever is
 * under the stage: swallowed once, for a moment. Returns the remover. */
function swallowClick(source?: Event) {
  let timer = 0;
  const swallow = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
    stop();
  };
  const onNextDown = (e: Event) => {
    if (e !== source) stop();
  };
  const stop = () => {
    clearTimeout(timer);
    window.removeEventListener("click", swallow, { capture: true });
    window.removeEventListener("pointerdown", onNextDown, { capture: true });
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  window.addEventListener("pointerdown", onNextDown, { capture: true });
  timer = window.setTimeout(stop, 700);
  return stop;
}

/** The full-screen stage every moment plays on: it ends itself after
 * `length` (scaled), and a tap skips it without the tap reaching the card
 * underneath. An ambient stage takes no taps at all. With `passTo`, a tap
 * that lands on that element (the card a boss entrance stands over) skips
 * the moment and then taps it, once, as the table meant: the stage hides on
 * the press and goes on the lift, so the press and the lift are both its.
 * A `hold` stage never ends on its own: its animation rests on the last
 * frame and a tap fades it out (the Pokémon evolution). */
function Stage({
  kind,
  className = "",
  length,
  scale,
  onDone,
  ambient = false,
  hold = false,
  passTo,
  style,
  children,
}: {
  kind: string;
  className?: string;
  length: number;
  scale: number;
  onDone: () => void;
  ambient?: boolean;
  hold?: boolean;
  passTo?: string;
  style?: Record<string, string | number>;
  children: ReactNode;
}) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  // Once only: a late timer must never end the moment after this one.
  const ended = useRef(false);
  const done = useRef(() => {
    if (ended.current) return;
    ended.current = true;
    onDoneRef.current();
  });
  const [skipping, setSkipping] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const pressed = useRef(false);
  useEffect(() => {
    // A held stage stays up on its last frame until the table taps it.
    if (hold) return;
    const id = setTimeout(() => done.current(), length * scale);
    return () => clearTimeout(id);
  }, [length, scale, hold]);
  const skip = (event: React.PointerEvent) => {
    event.stopPropagation();
    event.preventDefault();
    clearParticles();
    if (hold) {
      swallowClick(event.nativeEvent);
      setLeaving(true);
      setTimeout(() => done.current(), 300);
      return;
    }
    if (passTo) {
      pressed.current = true;
      setSkipping(true);
      // A press whose lift never arrives still ends the moment.
      setTimeout(() => done.current(), 1500);
      return;
    }
    swallowClick(event.nativeEvent);
    done.current();
  };
  const lift = (event: React.PointerEvent, cancelled = false) => {
    if (!pressed.current) return;
    pressed.current = false;
    event.stopPropagation();
    event.preventDefault();
    const stop = swallowClick(event.nativeEvent);
    const target = passTo ? document.querySelector<HTMLElement>(passTo) : null;
    const r = target?.getBoundingClientRect();
    const over =
      !cancelled &&
      !!r &&
      event.clientX >= r.left &&
      event.clientX <= r.right &&
      event.clientY >= r.top &&
      event.clientY <= r.bottom;
    done.current();
    if (over && target)
      // After this lift's own click (swallowed above) has gone by.
      setTimeout(() => {
        stop();
        target.click();
      }, 0);
  };
  return createPortal(
    <div
      className={`moment moment-${kind} ${ambient ? "ambient" : ""} ${skipping ? "skipping" : ""} ${leaving ? "leaving" : ""} ${className}`}
      style={
        {
          "--m": scale,
          "--stage-len": `${length * scale}ms`,
          ...style,
        } as CSSProperties
      }
      aria-hidden="true"
      onPointerDown={ambient ? undefined : skip}
      onPointerUp={ambient ? undefined : (e) => lift(e)}
      onPointerCancel={ambient ? undefined : (e) => lift(e, true)}
    >
      {children}
    </div>,
    document.body,
  );
}

/** Reduced Motion: the moment's words on a plaque that fades in and out,
 * nothing moving. */
function Still({
  moment,
  onDone,
  hurry,
}: {
  moment: Moment;
  onDone: () => void;
  /** Another plaque waits: this one reads quicker, so a run of them (a
   * boss's badge, its spoils, the next boss) never holds the table long. */
  hurry: boolean;
}) {
  const [kicker, title, line] = caption(moment);
  const [length] = useState(() => (hurry ? 1300 : line ? 2600 : 1600));
  // Nothing worth a plaque (a clash, a natural the card already shows).
  useEffect(() => {
    if (!title) onDone();
  }, [title, onDone]);
  if (!title) return null;
  return (
    <Stage
      kind="still"
      length={length}
      scale={1}
      onDone={onDone}
      ambient
      style={{ "--still": `${length}ms` }}
    >
      <div className="still-plaque">
        {kicker && <small>{kicker}</small>}
        <strong>{title}</strong>
        {line && <span>{line}</span>}
      </div>
    </Stage>
  );
}
/** A moment's words for the still plaque: kicker, title, line. */
function caption(m: Moment): [string, string, string] {
  switch (m.kind) {
    case "evolution":
      return [m.kicker, m.to, [m.change, m.line].filter(Boolean).join(" ")];
    case "entrance":
      return [m.kicker, m.title, ""];
    case "badge":
      return ["Badge earned", m.name, `${m.earned} of ${m.of}`];
    case "loot":
      return [m.kicker, m.name, m.rules ?? ""];
    case "milestone":
      return [m.kicker, m.title, m.line];
    case "sendin":
      return ["", `Go, ${m.name}!`, ""];
    case "faint":
      return ["Fainted", m.name, m.line];
    case "door":
      return [m.kicker, m.title, m.wanted ?? ""];
    case "thread":
      return ["", "By a thread", m.line];
    case "press":
      return m.bust
        ? ["", "Bust!", "The prizes are gone."]
        : ["", "Let it ride!", `${m.banked} banked`];
    case "join":
      return [m.hatched ? "Hatched" : "Caught", m.name, "Joined the team."];
    case "jinx":
      return m.lifted ? [m.kicker, m.rule, m.name] : [m.kicker, m.name, m.rule];
    case "dragonmove":
      return [m.dragon, m.name, ""];
    case "swing":
      return ["", "", ""];
    case "enraged":
      return [m.dragon, "Enraged", m.line];
    case "wanted":
      return ["Wanted", m.dragon, m.lair ? `Lair: ${m.lair}` : ""];
    case "shadow":
      return ["A shadow passes", m.dragon, ""];
    case "lore":
      return ["You learn", m.line, `${m.count} of 3 lore`];
    case "ally":
      return ["Joins the party", m.name, m.line];
    case "fallen":
      return [m.stand ? "Took the blow" : "Fallen", m.name, m.line];
    case "map":
      return ["The map", m.title, ""];
    case "road":
      return ["The road", m.region, m.words];
    case "echo":
      return ["Someone remembers", m.title, m.earlier];
    case "hidden":
      return ["Something else happens", m.line, ""];
    case "deed":
      return ["", "This is remembered.", ""];
    case "rival":
      return m.beat === "enter"
        ? ["Your rival", m.name, m.line]
        : m.beat === "redo"
          ? [m.name, "Do-Over", m.line]
          : [m.name, "Et tu?", m.line];
    default:
      return ["", "", ""];
  }
}

/* --- Natural 20 and 1 (moved here from Flourish.tsx, 2026-11-01) --------- */

/** The cracks a natural 1 splits the screen with, in a 100 x 100 box
 * centred on the number (50, 49): jagged lines run out to every edge. */
const CRACKS = [
  "M50 49 L46 41 L48 34 L42 25 L44 16 L37 0",
  "M50 49 L57 43 L62 44 L68 35 L77 32 L84 21 L100 13",
  "M50 49 L58 52 L66 50 L74 56 L86 55 L100 62",
  "M50 49 L55 58 L53 66 L60 75 L58 87 L64 105",
  "M50 49 L44 57 L38 58 L34 68 L26 75 L22 89 L12 105",
  "M50 49 L41 50 L33 45 L24 48 L14 42 L0 45",
  "M50 49 L43 45 L37 36 L28 33 L20 22 L8 17 L0 9",
  "M62 44 L66 51",
  "M53 66 L47 71 L44 79",
  "M33 45 L31 38 L24 35",
  "M74 56 L77 65 L84 70",
];

/** Gold rays and a stamped 20; for a 1 the table cracks like glass, the
 * screen shakes and the 1 splits in two and falls. */
function Natural({ m, scale, onDone }: ViewProps<"natural">) {
  const crit = m.nat === 20;
  const word = useRef<HTMLElement>(null);
  useTimeline(
    crit
      ? [
          [
            260,
            () => {
              flashLight({
                color: "#ffe47a",
                intensity: 1.3,
                radius: 0.68,
                duration: 680,
              });
              at(word.current, "shockwave", {
                count: 2,
                colors: ["#fff6d4", "#f2c94c"],
              });
              at(word.current, "flare", { colors: ["#fff8dc", "#f2c94c"] });
              at(word.current, "sparks", { count: 70, power: 1.2 });
            },
          ],
          [300, () => at(word.current, "confetti", { count: 36, power: 0.9 })],
        ]
      : [
          [
            520,
            () => {
              flashLight({
                color: "#e62420",
                intensity: 1.15,
                radius: 0.6,
                duration: 580,
              });
              at(word.current, "shockwave", {
                count: 1,
                colors: ["#ff4438", "#8a1a10"],
              });
              at(word.current, "shards", {
                count: 22,
                colors: ["#5a0a06", "#2a0402", "#8a1a10"],
              });
            },
          ],
        ],
    scale,
  );
  return (
    <Stage
      kind="natural"
      className={`natural-burst ${crit ? "crit" : "fumble"}`}
      length={crit ? 1500 : LENGTH.natural}
      scale={scale}
      onDone={onDone}
      ambient
    >
      {crit ? (
        <span className="natural-rays" />
      ) : (
        <svg
          className="natural-cracks"
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid slice"
        >
          {["glow", "line"].map((layer) => (
            <g key={layer} className={layer}>
              {CRACKS.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          ))}
        </svg>
      )}
      <span className="natural-word" ref={word}>
        <small>Natural</small>
        {crit ? (
          <strong>20</strong>
        ) : (
          <strong className="natural-split">
            <span className="half left">1</span>
            <span className="half right">1</span>
          </strong>
        )}
      </span>
    </Stage>
  );
}

/* --- Evolution (League) ------------------------------------------------- */

/** A type's glyph alone as a white silhouette. */
function Glyph({ type, className }: { type: PokemonType; className: string }) {
  const src = `url("${asset(`art/league/types/${type}.svg`)}")`;
  return (
    <span
      className={`evo-glyph ${className}`}
      style={{ maskImage: src, WebkitMaskImage: src }}
    />
  );
}

/** The table goes dark around a breathing light: the old form's glyph and
 * the new one's trade places, quicker each time but never faster than
 * three changes a second, while white motes are drawn in from the edges;
 * the light folds to a point, blooms once, and the new form lands in its
 * colours with its name and what it changed. */
function Evolution({ m, scale, onDone }: ViewProps<"evolution">) {
  const orb = useRef<HTMLDivElement>(null);
  const from = m.fromType ?? "normal";
  const to = m.toType ?? from;
  const pull = () =>
    at(orb.current, "implode", {
      count: 34,
      colors: ["#ffffff", "#eaf6ff", pokemonTypes[from].light],
    });
  useTimeline(
    [
      [500, pull],
      [1200, pull],
      [1900, pull],
      [2500, pull],
      [
        2950,
        () =>
          convergeStreams(orb.current, [
            pokemonTypes[from].light,
            pokemonTypes[to].light,
            "#ffffff",
          ]),
      ],
      [
        3550,
        () => {
          flashLight({
            color: pokemonTypes[to].light,
            intensity: 1.25,
            radius: 0.65,
            duration: 680,
          });
          at(orb.current, "sparks", {
            count: 90,
            power: 1.3,
            colors: [pokemonTypes[to].light, "#ffffff", "#fff3c8"],
          });
          at(orb.current, "firework", {
            count: 50,
            colors: [pokemonTypes[to].light, "#ffffff"],
          });
        },
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="evolution"
      length={LENGTH.evolution}
      scale={scale}
      onDone={onDone}
      hold
      style={{ ...typeVars("from", from), ...typeVars("to", to) }}
    >
      <span className="evo-backdrop" />
      <span className="evo-rays" />
      <p className="evo-kicker">{m.kicker}</p>
      <div className="evo-orb" ref={orb}>
        <span className="evo-halo" />
        <Glyph type={from} className="old" />
        <Glyph type={to} className="new" />
        <TypeMark type={to} className="evo-medal" />
      </div>
      <span className="evo-bloom" />
      <div className="evo-title">
        <strong>{m.to}</strong>
        {m.change && <span>{m.change}</span>}
      </div>
      <p className="evo-hint">Tap to continue</p>
    </Stage>
  );
}

/** Pub Crawl's level up: the class's name on an iron plate heats from cold
 * to white under three hammer strikes, sparks flying off each, and the new
 * level stamps over it in gold. */
function LevelUp({ m, scale, onDone }: ViewProps<"evolution">) {
  const plate = useRef<HTMLDivElement>(null);
  const strike = (n: number) => () =>
    at(plate.current, "sparks", {
      count: 26 + n * 12,
      power: 0.7 + n * 0.15,
      colors: ["#ffd27a", "#ff8a2a", "#fff1c2"],
      angle: -Math.PI / 2,
      spread: Math.PI * 1.3,
    });
  useTimeline(
    [
      [900, strike(0)],
      [1400, strike(1)],
      [
        1650,
        () =>
          convergeStreams(plate.current, ["#ffd27a", "#ff8a2a", "#fff1c2"]),
      ],
      [1900, strike(2)],
      [
        2350,
        () => {
          flashLight({
            color: "#ffaa44",
            intensity: 1.15,
            radius: 0.58,
            duration: 600,
          });
          at(plate.current, "embers", {
            count: 40,
            colors: ["#ffb347", "#ff7a1a"],
          });
        },
      ],
    ],
    scale,
  );
  return (
    <Stage kind="levelup" length={3900} scale={scale} onDone={onDone} hold>
      <span className="forge-backdrop" />
      <p className="forge-kicker">{m.kicker}</p>
      {m.classId && (
        // The Quest 2.1: the class's mark, struck on the anvil.
        <div className="forge-mark">
          <svg viewBox="0 0 512 512" aria-hidden="true">
            <path d={questArt[classMark(m.classId)]} />
          </svg>
        </div>
      )}
      <div className="forge-plate" ref={plate}>
        <span className="forge-old">{m.from}</span>
        <span className="forge-new">{m.to}</span>
      </div>
      {m.change && <p className="forge-change">{m.change}</p>}
      {m.line && <p className="forge-line">{m.line}</p>}
      <p className="evo-hint">Tap to continue</p>
    </Stage>
  );
}

/* --- Entrances ---------------------------------------------------------- */

function Entrance({ m, scale, onDone }: ViewProps<"entrance">) {
  if (m.dragon) return <LairEntrance m={m} scale={scale} onDone={onDone} />;
  if (m.style === "legendary")
    return <Legendary m={m} scale={scale} onDone={onDone} />;
  if (m.style === "boss" || m.style === "final")
    return <Gate m={m} scale={scale} onDone={onDone} />;
  if (m.style === "ambush")
    return <Ambush m={m} scale={scale} onDone={onDone} />;
  return <Versus m={m} scale={scale} onDone={onDone} />;
}

/** Two panels shear in from opposite corners, the table's side and the
 * foe's, speed lines streaming; VS drops between them with a spark ring and
 * a jolt, holds, and the panels shear away. The Champion's is gold and
 * longer; an Elite Four member after the first is quicker. */
function Versus({ m, scale, onDone }: ViewProps<"entrance">) {
  const mark = useRef<HTMLElement>(null);
  const repeat = m.style === "elite" && !/· 1 of/.test(m.kicker);
  const champion = m.style === "champion";
  const length = champion ? 3300 : repeat ? 1800 : LENGTH.entrance;
  useTimeline(
    [
      [
        repeat ? 260 : 430,
        () => {
          at(mark.current, "streaks", {
            count: champion ? 46 : 30,
            power: 1.5,
            colors: ["#ffffff", champion ? "#ffe39a" : "#fff3c8"],
          });
          at(mark.current, "sparks", {
            count: champion ? 110 : 70,
            power: 1.15,
            colors: champion
              ? ["#fff3c8", "#f2c94c", "#ffffff"]
              : [
                  "#ffffff",
                  "#ffe9a8",
                  pokemonTypes[m.foe.type ?? "normal"].light,
                ],
          });
        },
      ],
      ...(champion
        ? ([
            [700, () => at(mark.current, "confetti", { count: 40, power: 1 })],
          ] as [number, () => void][])
        : []),
    ],
    scale,
  );
  return (
    <Stage
      kind="entrance"
      passTo=".game-card"
      className={`versus vs-${m.style}${repeat ? " vs-quick" : ""}`}
      length={length}
      scale={scale}
      onDone={onDone}
      style={{
        ...typeVars("hero", m.hero?.type),
        ...typeVars(
          "foe",
          m.foe.type,
          m.style === "villain" ? "dark" : "normal",
        ),
        // The Champion stands in gold, whatever its type.
        ...(champion ? { "--foe": "#ffe39a", "--foe-deep": "#8a5a10" } : {}),
      }}
    >
      <div className="vs-panel hero">
        <span className="vs-lines" />
        <div className="vs-who">
          {m.hero?.type && <TypeMark type={m.hero.type} />}
          <div>
            <small>{m.hero ? "You" : ""}</small>
            <strong>{m.hero?.name ?? "The table"}</strong>
            <span className="vs-hp">
              {m.heartsWord} {m.hearts}/{m.max}
            </span>
          </div>
        </div>
      </div>
      <div className="vs-panel foe">
        <span className="vs-lines" />
        <div className="vs-who">
          <div>
            <small>{m.kicker}</small>
            <strong>{m.title}</strong>
            {m.badge && (
              <span className="vs-badge">
                {m.badge.art && <img src={m.badge.art} alt="" />}
                For the {m.badge.name}
              </span>
            )}
          </div>
          {m.foe.type && <TypeMark type={m.foe.type} />}
        </div>
      </div>
      <span className="vs-slash" />
      <b className="vs-mark" ref={mark}>
        <i>V</i>
        <i>S</i>
      </b>
    </Stage>
  );
}

/** A Legendary: the table goes still and dark, the ground shakes twice, an
 * aura in its type's colour rises, and its name lifts out of the dark. */
/** The ground shaking: dust lifting off the floor and grit shaken down. */
function tremor() {
  burst("dust", {
    y: window.innerHeight,
    count: 22,
    colors: ["#6a6280", "#8c84a6"],
    angle: -Math.PI / 2,
    spread: 1,
  });
  burst("shards", {
    y: -10,
    count: 14,
    power: 0.25,
    colors: ["#4a4458", "#6a6280"],
    angle: Math.PI / 2,
    spread: 0.6,
  });
}

function Legendary({ m, scale, onDone }: ViewProps<"entrance">) {
  const name = useRef<HTMLElement>(null);
  const color = pokemonTypes[m.foe.type ?? "psychic"].light;
  useTimeline(
    [
      [400, tremor],
      [1100, tremor],
      [1500, () => burst("motes", { count: 50, colors: [color, "#ffffff"] })],
      [
        1900,
        () =>
          at(name.current, "sparks", { count: 60, colors: [color, "#ffffff"] }),
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="entrance"
      passTo=".game-card"
      className="legendary"
      length={3500}
      scale={scale}
      onDone={onDone}
      style={typeVars("foe", m.foe.type, "psychic")}
    >
      <span className="legend-dark" />
      <span className="legend-rays" />
      <span className="legend-aura" />
      <span className="legend-ring" />
      <p className="legend-kicker">{m.kicker}</p>
      <strong className="legend-name" ref={name}>
        {m.title}
      </strong>
      {m.foe.type && <TypeMark type={m.foe.type} className="legend-type" />}
    </Stage>
  );
}

/** The dragon wakes (The Quest 2.1, M15): the table goes black, the ground
 * shakes, one eye opens in the dragon's colours and narrows on the table,
 * its name burns in under "It's awake", then its scales and the lore the
 * party brings line up under it. A tap skips. */
function LairEntrance({ m, scale, onDone }: ViewProps<"entrance">) {
  const eye = useRef<HTMLDivElement>(null);
  const [bright, deep] = dragonColors(m.dragon!.id);
  useTimeline(
    [
      [380, tremor],
      [
        900,
        () =>
          at(eye.current, "embers", {
            count: 70,
            colors: [bright, deep, "#fff1c2"],
            power: 0.9,
          }),
      ],
      [1650, () => at(eye.current, "motes", { count: 40, colors: [bright] })],
    ],
    scale,
  );
  const scales = m.dragon!.scales;
  return (
    <Stage
      kind="entrance"
      passTo=".game-card"
      className="lair"
      length={4600}
      scale={scale}
      onDone={onDone}
      style={dragonStyle(m.dragon!.id)}
    >
      <span className="lair-dark" />
      <div className="lair-eye" ref={eye}>
        <DragonEye mode="open" />
      </div>
      <small className="lair-kicker">{m.kicker}</small>
      <p className="lair-name" aria-hidden="true">
        {[...m.title].map((ch, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {ch}
          </span>
        ))}
      </p>
      <span className="lair-scales">
        {Array.from({ length: scales }, (_, i) => (
          <i key={i} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </span>
      <span className="lair-tally">
        {m.heartsWord} {m.hearts}/{m.max}
        {m.dragon!.lore > 0 && ` · ${m.dragon!.lore} lore`}
      </span>
    </Stage>
  );
}

/** Pub Crawl's floor boss: an iron portcullis slams down, dust bursts along
 * its foot, the boss's name hangs on a burned sign that swings to rest,
 * then the gate lifts on the card. The last boss's sign is gilt. */
function Gate({ m, scale, onDone }: ViewProps<"entrance">) {
  useTimeline(
    [
      [
        430,
        () =>
          burst("dust", {
            y: window.innerHeight * 0.98,
            count: 44,
            colors: ["#b49a74", "#8a7558", "#d8c4a0"],
            angle: -Math.PI / 2,
            spread: 2.4,
            power: 0.9,
          }),
      ],
      [
        470,
        () => {
          flashLight({
            y: window.innerHeight * 0.94,
            color: "#ff9a38",
            intensity: 1.05,
            radius: 0.56,
            duration: 540,
          });
          burst("streaks", {
            y: window.innerHeight * 0.97,
            count: 22,
            power: 1.1,
            colors: ["#ffd27a", "#fff1c2", "#ff8a2a"],
            angle: -Math.PI / 2,
            spread: 2.4,
          });
          burst("sparks", {
            y: window.innerHeight * 0.97,
            count: 26,
            colors: ["#ffd27a", "#ff8a2a"],
            angle: -Math.PI / 2,
            spread: 2.6,
          });
        },
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="entrance"
      passTo=".game-card"
      className={`gate gate-${m.style}`}
      length={LENGTH.entrance + 200}
      scale={scale}
      onDone={onDone}
    >
      <span className="gate-shade" />
      <span className="gate-bars" />
      {/^Sir (Chad|Bradley)$/.test(m.kicker ?? "") && (
        // The Quest 2.1 (M13): three gold pennants drop in, a cape on
        // each, before the sign. Sir Bradley is Sir Chad in a save from
        // before the Rivals Phase 1 rename (its snapshot keeps the name).
        <div className="company-pennants" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="pennant"
              style={{ "--i": i } as React.CSSProperties}
            >
              <svg viewBox="0 0 512 512">
                <path d={questArt.capes} />
              </svg>
            </span>
          ))}
        </div>
      )}
      <div className="gate-sign">
        <span className="gate-chain left" />
        <span className="gate-chain right" />
        <div className="gate-board">
          <small>{m.kicker}</small>
          <strong>{m.title}</strong>
        </div>
      </div>
    </Stage>
  );
}

/** An ambush: three claw slashes rip across and the word lands. */
function Ambush({ m, scale, onDone }: ViewProps<"entrance">) {
  return (
    <Stage
      kind="entrance"
      passTo=".game-card"
      className="ambush"
      length={1300}
      scale={scale}
      onDone={onDone}
    >
      <span className="claw c1" />
      <span className="claw c2" />
      <span className="claw c3" />
      <div className="ambush-word">
        <strong>{m.kicker}!</strong>
        <small>{m.title}</small>
      </div>
    </Stage>
  );
}

/* --- League fights ------------------------------------------------------ */

/** The two types meet over the card: the stronger shatters the other and
 * flies into the strip's edge chip; an even matchup only clinks. */
function Clash({ m, scale, onDone }: ViewProps<"clash">) {
  const mine = useRef<HTMLDivElement>(null);
  const theirs = useRef<HTMLDivElement>(null);
  const even = m.edge === "even";
  const winner = m.edge === "advantage" ? mine : theirs;
  const loser = m.edge === "advantage" ? theirs : mine;
  const loserType = m.edge === "advantage" ? m.theirs : m.mine;
  useTimeline(
    [
      [
        330,
        () => {
          const a = mine.current?.getBoundingClientRect();
          const b = theirs.current?.getBoundingClientRect();
          const x = a && b ? (a.right + b.left) / 2 : undefined;
          const y = a ? a.top + a.height / 2 : undefined;
          burst("sparks", {
            x,
            y,
            count: even ? 30 : 56,
            power: even ? 0.6 : 1,
          });
          if (!even) {
            flashLight({
              x,
              y,
              color:
                m.edge === "advantage"
                  ? pokemonTypes[m.mine].light
                  : pokemonTypes[m.theirs].light,
              intensity: 1.1,
              radius: 0.54,
              duration: 500,
            });
            burst("flare", {
              x,
              y,
              colors: [
                m.edge === "advantage"
                  ? pokemonTypes[m.mine].light
                  : pokemonTypes[m.theirs].light,
                "#ffffff",
              ],
            });
            burst("streaks", { x, y, count: 24, power: 1.2 });
          }
          if (!even)
            at(loser.current, "shards", {
              count: 22,
              colors: [
                pokemonTypes[loserType].light,
                pokemonTypes[loserType].deep,
                "#ffffff",
              ],
            });
        },
      ],
      ...(!even
        ? ([
            [
              760,
              () => {
                if (flyTarget("matchup"))
                  void flyTo(
                    winner.current?.querySelector(".type-mark") ?? null,
                    "matchup",
                    {
                      duration: 380 * scale,
                    },
                  );
              },
            ],
          ] as [number, () => void][])
        : []),
    ],
    scale,
  );
  return (
    <Stage
      kind="clash"
      className={`clash-${m.edge}`}
      length={even ? 760 : LENGTH.clash}
      scale={scale}
      onDone={onDone}
      ambient
      style={{ ...typeVars("mine", m.mine), ...typeVars("theirs", m.theirs) }}
    >
      <span className="clash-flash" />
      <div className="clash-side mine" ref={mine}>
        <TypeMark type={m.mine} />
      </div>
      <div className="clash-side theirs" ref={theirs}>
        <TypeMark type={m.theirs} />
      </div>
      {!even && (
        <p className="clash-word">
          <strong>
            {m.edge === "advantage"
              ? "Super effective!"
              : "Super effective on you!"}
          </strong>
          {/* What the edge does here (2026-11-01, owner: why show it at
              all on a strike?): a strike is settled by it alone; a dice
              fight rolls extra dice. */}
          <small>{clashLine(m)}</small>
        </p>
      )}
    </Stage>
  );
}

/** What a type edge does to the card: a strike is won or lost on it; a
 * dice fight rolls extra dice and keeps the best (or, against it, the
 * worst). */
function clashLine(m: Of<"clash">) {
  const ours = m.edge === "advantage";
  if (m.strike) return ours ? "Your type wins it." : "Their type wins it.";
  return ours ? "Extra dice: keep the best." : "Extra dice: keep the worst.";
}

/** A caught Pokémon sent in: a ball arcs onto the table and opens in its
 * type's light. */
function SendIn({ m, scale, onDone }: ViewProps<"sendin">) {
  const light = useRef<HTMLSpanElement>(null);
  const color = pokemonTypes[m.type ?? "normal"].light;
  useTimeline(
    [
      [
        560,
        () =>
          at(light.current, "sparks", {
            count: 50,
            colors: [color, "#ffffff"],
          }),
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="sendin"
      className={m.ally ? "ally" : ""}
      length={LENGTH.sendin}
      scale={scale}
      onDone={onDone}
      style={typeVars("c", m.type)}
    >
      {/* The Quest's ally steps in on a gold light, with no ball. */}
      {!m.ally && (
        <div className="sendin-arc">
          <div className="mini-ball">
            <span className="top" />
            <span className="bottom" />
            <span className="button" />
          </div>
        </div>
      )}
      <span className="sendin-light" ref={light} />
      {m.ally && (
        <div className="sendin-medal">
          <AllyMedal name={m.name} />
        </div>
      )}
      {m.type && <TypeMark type={m.type} className="sendin-mark" />}
      <strong className="sendin-word">Go, {m.name}!</strong>
      {m.bonus && <small className="sendin-bonus">{m.bonus}</small>}
    </Stage>
  );
}

/* --- The run's first card ----------------------------------------------- */

/** The League: one ball rolls in, wobbles three times and bursts open in the
 * starter's colour; Pub Crawl: a card rises from a fanned spread, turns once
 * with a gilt edge and lands as tonight's omen. Either way the card turns
 * over underneath, and the stage fades off it. */
function Omen({ m, scale, onDone }: ViewProps<"omen">) {
  const core = useRef<HTMLDivElement>(null);
  const color = pokemonTypes[m.type ?? "normal"].light;
  useTimeline(
    m.league
      ? [
          [700, () => at(core.current, "sparks", { count: 8, power: 0.3 })],
          [1100, () => at(core.current, "sparks", { count: 8, power: 0.3 })],
          [1500, () => at(core.current, "sparks", { count: 10, power: 0.35 })],
          [
            1750,
            () => {
              at(core.current, "sparks", {
                count: 90,
                power: 1.3,
                colors: [color, "#ffffff"],
              });
              at(core.current, "confetti", {
                count: 30,
                power: 0.8,
                colors: [color, "#ffffff", "#f2c94c"],
              });
            },
          ],
        ]
      : [
          [
            900,
            () =>
              at(core.current, "embers", {
                count: 36,
                colors: ["#ffd27a", "#ff9a3a", "#fff1c2"],
              }),
          ],
          [
            1250,
            () =>
              at(core.current, "sparks", {
                count: 50,
                colors: ["#fff3c8", "#f2c94c"],
              }),
          ],
        ],
    scale,
  );
  return (
    <Stage
      kind="omen"
      className={m.league ? "omen-ball" : "omen-tarot"}
      length={m.league ? LENGTH.omen : 2300}
      scale={scale}
      onDone={onDone}
      style={typeVars("c", m.type)}
    >
      <span className="omen-shade" />
      {m.league ? (
        <div className="omen-roll" ref={core}>
          <div className="omen-ballbody">
            <span className="top" />
            <span className="bottom" />
            <span className="button" />
          </div>
        </div>
      ) : (
        <div className="tarot" ref={core}>
          {[-2, -1, 1, 2].map((i) => (
            <span
              key={i}
              className="tarot-back fan"
              style={{ "--i": i } as CSSProperties}
            />
          ))}
          <span className="tarot-back rise" />
        </div>
      )}
      <span className="omen-beam" />
      <div className="omen-name">
        <small>{m.league ? "Your starter" : "Tonight's omen"}</small>
        <strong>{m.title}</strong>
      </div>
    </Stage>
  );
}

/* --- Prizes ------------------------------------------------------------- */

/** A gym's badge: it pops from the table spinning, a glint runs over it, its
 * name sets under it, and it flies into the strip's badges chip. */
function Badge({ m, scale, onDone }: ViewProps<"badge">) {
  const coin = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  useTimeline(
    [
      [
        520,
        () => {
          flashLight({
            color: pokemonTypes[m.type ?? "normal"].light,
            intensity: 1.1,
            radius: 0.6,
            duration: 600,
          });
          at(coin.current, "flare", {
            colors: ["#fff8dc", pokemonTypes[m.type ?? "normal"].light],
          });
          at(coin.current, "sparks", { count: 64, power: 1.1 });
        },
      ],
      [
        1350,
        () => {
          streamToChip(
            coin.current,
            "badges",
            [pokemonTypes[m.type ?? "normal"].light, "#ffe89e", "#ffffff"],
            0.54 * scale,
          );
          void flyTo(coin.current, "badges", { duration: 560 * scale });
          setGone(true);
        },
      ],
    ],
    scale,
  );
  const mask = m.art ? `url("${m.art}")` : undefined;
  return (
    <Stage
      kind="badge"
      length={LENGTH.badge}
      scale={scale}
      onDone={onDone}
      style={typeVars("c", m.type)}
    >
      <span className="badge-shade" />
      <span className="badge-rays" />
      <div className={`badge-coin${gone ? " gone" : ""}`} ref={coin}>
        {m.art ? <img src={m.art} alt="" /> : <TypeMark type={m.type} />}
        {mask && (
          <span
            className="badge-glint"
            style={{ maskImage: mask, WebkitMaskImage: mask }}
          />
        )}
      </div>
      <p className="badge-words">
        <strong>{m.name}</strong>
        <small>
          Badge earned · {m.earned} of {m.of}
        </small>
      </p>
    </Stage>
  );
}

/** An item or a piece of gear: it rises in a pillar of light coloured by
 * how rare it is, turns once, and drops into the bag chip. */
function LootFound({ m, scale, onDone }: ViewProps<"loot">) {
  const item = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const colors =
    m.tier === "gold"
      ? ["#fff3c8", "#f2c94c", "#ffffff"]
      : m.tier === "violet"
        ? ["#e9d6ff", "#a86bff", "#ffffff"]
        : ["#ffe2b8", "#d39b55", "#ffffff"];
  useTimeline(
    [
      [200, () => at(item.current, "motes", { count: 28, colors })],
      [420, () => at(item.current, "sparks", { count: 40, colors })],
      [
        900,
        () => {
          streamToChip(item.current, "satchel", colors, 0.5 * scale);
          void flyTo(item.current, "satchel", { duration: 520 * scale });
          setGone(true);
        },
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="loot"
      className={`tier-${m.tier}`}
      length={LENGTH.loot}
      scale={scale}
      onDone={onDone}
    >
      <span className="loot-shade" />
      <span className="loot-pillar" />
      <div className={`loot-item${gone ? " gone" : ""}`} ref={item}>
        <CrawlIcon name={m.icon} theme={crawlTheme(m.packId)} />
      </div>
      <p className="loot-words">
        <small>{m.kicker}</small>
        <strong>
          {m.name}
          {m.more > 0 && <em> +{m.more} more</em>}
        </strong>
      </p>
    </Stage>
  );
}

/** A ribbon across the top for the deck's milestones; the table plays on
 * under it. */
/** The dragon's move (The Quest 2.0, M16): its name slams in from the top
 * edge with a flash and a shake, then clears to the card. Taps go
 * through; a roll cuts it. */

/** An ally's medallion: a struck gold ring with its emblem; `fallen` is
 * cold iron, cracked. */
function AllyMedal({
  name,
  fallen = false,
}: {
  name: string;
  fallen?: boolean;
}) {
  return (
    <svg
      className={`ally-medal${fallen ? " fallen" : ""}`}
      viewBox="-60 -60 120 120"
      aria-hidden="true"
    >
      <circle className="medal-rim" r="56" />
      <circle className="medal-field" r="46" />
      <path
        className="medal-mark"
        d={questArt[allyMark(name)]}
        transform="translate(-32 -32) scale(0.125)"
      />
      {fallen && (
        <path
          className="medal-crack"
          d="M-6 -56 L2 -30 L-8 -8 L6 12 L-4 34 L4 56"
        />
      )}
    </svg>
  );
}

/** The dragon's shadow crossing the screen: a wyvern in flight, soft at
 * the edges, in the dragon's deep colour (The Quest 2.1; a clipped shape
 * before). */
function DragonShadow() {
  return (
    <svg className="dragon-wing" viewBox="0 0 512 512" aria-hidden="true">
      <path d={questArt["dragon-ice"]} />
    </svg>
  );
}

/** A race's 3, 2, 1, go, after the move's name (The Quest 2.1). */
const RACE_MS = 2600;

/** The dragon's move as its round turns over (M16; The Quest 2.1 gives
 * each kind its own telegraph): a move that costs hearts sweeps the
 * dragon's breath across the screen; one that makes the swing harder casts
 * its wing's shadow, which lingers; one that makes it easier dims; one for
 * the table alone slams its name in with sparks. Taps go through, and a roll
 * cuts it short. */
function DragonMoveSlam({ m, scale, onDone }: ViewProps<"dragonmove">) {
  const name = useRef<HTMLParagraphElement>(null);
  const [bright, deep] = dragonColors(m.id);
  useTimeline(
    [
      [
        260,
        () => {
          if (m.effect === "hurt") {
            tremor();
            burst("streaks", {
              x: 0,
              y: window.innerHeight * 0.25,
              count: 34,
              power: 1.6,
              colors: [bright, deep, "#fff1c2"],
              angle: Math.PI / 5,
              spread: 0.7,
            });
          } else
            at(name.current, "sparks", {
              count: m.effect === "easier" ? 14 : 36,
              power: 0.9,
              colors: [bright, "#fff1c2"],
            });
        },
      ],
    ],
    scale,
  );
  const note =
    m.effect === "hurt"
      ? "It hurts"
      : m.effect === "harder"
        ? "Swing 2 harder"
        : m.effect === "easier"
          ? "Swing 2 easier"
          : "";
  return (
    <Stage
      kind="dragonmove"
      className={`${m.enraged ? "enraged" : ""} move-${m.effect ?? "table"}`}
      style={dragonStyle(m.id)}
      length={LENGTH.dragonmove + (m.countdown ? RACE_MS : 0)}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <span className="dragonmove-flash" />
      {m.effect === "hurt" && <span className="dragonmove-breath" />}
      {m.effect === "harder" && <DragonShadow />}
      <p className="dragonmove-name" ref={name}>
        {m.name}
      </p>
      {note && <small className="dragonmove-note">{note}</small>}
      {m.countdown && (
        // A race: 3, 2, 1, go, in the dragon's colour, after the name.
        <span className="race-count" aria-hidden="true">
          {["3", "2", "1", "Go!"].map((n, i) => (
            <b key={n} style={{ "--i": i } as React.CSSProperties}>
              {n}
            </b>
          ))}
        </span>
      )}
    </Stage>
  );
}

/** A swing at the dragon (The Quest 2.1): a hit breaks scales off in a
 * spray of shards toward the strip's scale row, a white flash and a jolt; a
 * miss is the dragon's colour washing in from the edges and a shudder.
 * Taps go through. */
function Swing({ m, scale, onDone }: ViewProps<"swing">) {
  const [bright, deep] = dragonColors(m.id);
  useTimeline(
    [
      [
        40,
        () => {
          const strip = document.querySelector(".hud-scales");
          const r = strip?.getBoundingClientRect();
          if (m.hit) {
            burst("shards", {
              y: window.innerHeight * 0.42,
              count: 26 * m.scales,
              power: 1.3,
              colors: [bright, deep, "#fff6d6"],
            });
            if (r)
              burst("sparks", {
                x: r.left + r.width / 2,
                y: r.top + r.height / 2,
                count: 24,
                power: 0.5,
                colors: [bright, "#ffffff"],
              });
          } else tremor();
        },
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="swing"
      className={m.hit ? "hit" : "miss"}
      style={dragonStyle(m.id)}
      length={LENGTH.swing}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <span className="swing-flash" />
    </Stage>
  );
}

/** The enrage contest (The Quest 2.0, M18): an eye narrows in the dark and
 * the word burns in; the screen's edge then stays lit (`.lair-edge`). */
function Enraged({ m, scale, onDone }: ViewProps<"enraged">) {
  const [bright, deep] = dragonColors(m.id);
  useTimeline(
    [
      [250, tremor],
      [
        700,
        () =>
          burst("embers", {
            count: 90,
            colors: [bright, deep, "#fff1c2"],
            power: 1.3,
          }),
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="enraged"
      length={LENGTH.enraged}
      scale={scale}
      onDone={onDone}
      style={dragonStyle(m.id)}
    >
      <div className="enraged-eye">
        <DragonEye mode="rage" />
      </div>
      <p className="enraged-word">Enraged</p>
      <small className="enraged-line">
        {m.dragon}. {m.line}
      </small>
    </Stage>
  );
}

/** The dragon revealed (The Quest 2.0 Phase 3, M2): night falls, a wing's
 * shadow sweeps the screen, and the dragon's name burns in letter by
 * letter in its colour under "Wanted", then its lair. A tap skips. */
function Wanted({ m, scale, onDone }: ViewProps<"wanted">) {
  return (
    <Stage
      kind="wanted"
      length={LENGTH.wanted}
      scale={scale}
      onDone={onDone}
      style={dragonStyle(m.id)}
    >
      <DragonShadow />
      <small className="wanted-kicker">Wanted</small>
      <p className="wanted-name" aria-hidden="true">
        {[...m.dragon].map((ch, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {ch}
          </span>
        ))}
      </p>
      {m.lair && <small className="wanted-lair">Lair: {m.lair}</small>}
      {/* Three unlit runes: the lore still to find (Phase 4). */}
      <span className="lore-runes wanted-runes" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </Stage>
  );
}

/** A dragon sign (M9): no banner, only the wing's shadow crossing the card
 * once in the dragon's colour, with a tremor. Taps go through. */
function Shadow({ m, scale, onDone }: ViewProps<"shadow">) {
  return (
    <Stage
      kind="shadow"
      length={LENGTH.shadow}
      scale={scale}
      onDone={onDone}
      ambient
      style={dragonStyle(m.id)}
    >
      <DragonShadow />
    </Stage>
  );
}

/** A dragon lore found (The Quest 2.0 Phase 4, M8): the dragon's line in
 * its colour, kicker "You learn", then the rune on the strip lights. */
function LoreFound({ m, scale, onDone }: ViewProps<"lore">) {
  return (
    <Stage
      kind="lore"
      length={LENGTH.lore}
      scale={scale}
      onDone={onDone}
      style={dragonStyle(m.id)}
    >
      <svg className="lore-stone" viewBox="0 0 512 512" aria-hidden="true">
        <path d={questArt.dragon} />
      </svg>
      <small className="lore-kicker">You learn</small>
      <p className="lore-line">{m.line}</p>
      <span className="lore-runes" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <i
            key={i}
            className={`${i < m.count ? "lit" : ""}${i === m.count - 1 ? " new" : ""}`}
          />
        ))}
      </span>
    </Stage>
  );
}

/** An ally joins (M10): the name, kicker "Joins the party", what they do
 * and their ritual under. */
function AllyJoins({ m, scale, onDone }: ViewProps<"ally">) {
  const medal = useRef<HTMLDivElement>(null);
  useTimeline(
    [
      [
        420,
        () =>
          at(medal.current, "sparks", {
            count: 60,
            colors: ["#fff3c8", "#f2c94c", "#ffffff"],
          }),
      ],
    ],
    scale,
  );
  return (
    <Stage kind="ally" length={LENGTH.ally} scale={scale} onDone={onDone}>
      <span className="ally-light" />
      <div className="ally-medal-wrap" ref={medal}>
        <span className="ally-rays" />
        <AllyMedal name={m.name} />
      </div>
      <small className="ally-kicker">Joins the party</small>
      <strong className="ally-name">{m.name}</strong>
      <span className="ally-line">{m.line}</span>
    </Stage>
  );
}

/** An ally dies (M12): the name in white on black, one candle lit under
 * it; on a last stand, kicker "Took the blow". */
function Fallen({ m, scale, onDone }: ViewProps<"fallen">) {
  return (
    <Stage kind="fallen" length={LENGTH.fallen} scale={scale} onDone={onDone}>
      <div className="fallen-medal-wrap">
        <AllyMedal name={m.name} fallen />
      </div>
      <small className="fallen-kicker">
        {m.stand ? "Took the blow" : "Fallen"}
      </small>
      <strong className="fallen-name">{m.name}</strong>
      <span className="wiped-candle fallen-candle" aria-hidden="true">
        <i />
      </span>
      <span className="fallen-line">{m.line}</span>
    </Stage>
  );
}

/** The map opens (The Quest 2.0 Phase 5, M3): the parchment unrolls with
 * the two regions offered lit and their three words, then rolls up to the
 * card and its plaques. Taps go through. */
function MapOpens({ m, scale, onDone }: ViewProps<"map">) {
  return (
    <Stage kind="map" length={LENGTH.map} scale={scale} onDone={onDone} ambient>
      <div className="map-scroll">
        <QuestMap quest={m.quest} />
      </div>
    </Stage>
  );
}

/** The road so far (M4): the map as a strip across the middle, the road
 * inked to the new region, its name writing in. Taps go through. */
function RoadSoFar({ m, scale, onDone }: ViewProps<"road">) {
  // The strip shows the row the new region is on (the lair at the top).
  const depth = QUEST_MAP.findIndex((row) =>
    row.some((r) => r.label === m.region),
  );
  const y = depth === 0 ? 282 : depth === 1 ? 152 : 38;
  return (
    <Stage
      kind="road"
      length={LENGTH.road}
      scale={scale}
      onDone={onDone}
      ambient
      style={{ "--road-y": y }}
    >
      <div className="road-strip">
        <QuestMap quest={m.quest} words={false} draw />
      </div>
      <strong className="road-name">{m.region}</strong>
      {m.words && <span className="road-words">{m.words}</span>}
    </Stage>
  );
}

/** An echo (The Quest 2.0 Phase 6, M14): the screen warms to sepia, the
 * earlier card's title shows faintly, then the echo's over it. */
function Echo({ m, scale, onDone }: ViewProps<"echo">) {
  return (
    <Stage kind="echo" length={LENGTH.echo} scale={scale} onDone={onDone}>
      <svg className="echo-quill" viewBox="0 0 512 512" aria-hidden="true">
        <path d={questArt.quill} />
      </svg>
      {m.earlier && <span className="echo-earlier">{m.earlier}</span>}
      <strong className="echo-title">{m.title}</strong>
    </Stage>
  );
}

/** A hidden result (M22): the outcome in gold under a "?" seal. Taps go
 * through. */
function HiddenResult({ m, scale, onDone }: ViewProps<"hidden">) {
  return (
    <Stage
      kind="hidden"
      length={LENGTH.hidden}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <span className="hidden-seal">?</span>
      <span className="hidden-line">{m.line}</span>
      {m.counter && <span className="hidden-counter">{m.counter}</span>}
    </Stage>
  );
}

/** A deed set (M23): three words under the card as it leaves. */
function Remembered({ scale, onDone }: ViewProps<"deed">) {
  return (
    <Stage
      kind="deed"
      length={LENGTH.deed}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <span className="deed-words">This is remembered.</span>
    </Stage>
  );
}

function Milestone({ m, scale, onDone }: ViewProps<"milestone">) {
  // A plain game's first card: gilt sparks and confetti off the card as
  // the ribbon drops (`opening`).
  useTimeline(
    m.opening
      ? [
          [
            180,
            () =>
              at(document.querySelector(".game-card"), "sparks", {
                count: 46,
                power: 1.1,
              }),
          ],
          [
            240,
            () =>
              at(document.querySelector(".game-card"), "confetti", {
                count: 34,
                power: 0.9,
              }),
          ],
        ]
      : [],
    scale,
  );
  return (
    <Stage
      kind="milestone"
      className={m.opening ? "opening" : ""}
      length={LENGTH.milestone}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <div className="milestone-cloth">
        <small>{m.kicker}</small>
        <strong>{m.title}</strong>
        {m.line && <span>{m.line}</span>}
      </div>
    </Stage>
  );
}

/* --- The team: a faint, a hatch, a Legendary caught ----------------------- */

/** A caught Pokémon fainted for good (a Nuzlocke): no burst. Its medallion
 * holds in its colour, the light behind it goes out, the colour drains to
 * grey and pale motes drift up as it sinks. The quietest moment there is. */
function Faint({ m, scale, onDone }: ViewProps<"faint">) {
  const mark = useRef<HTMLDivElement>(null);
  const color = pokemonTypes[m.type ?? "normal"].light;
  useTimeline(
    [
      [
        900,
        () =>
          at(mark.current, "embers", {
            count: 26,
            power: 0.7,
            colors: ["#d8d2c8", "#ffffff", color],
          }),
      ],
      [
        1500,
        () =>
          at(mark.current, "embers", {
            count: 14,
            power: 0.5,
            colors: ["#a9a29a", "#d8d2c8"],
          }),
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="faint"
      length={LENGTH.faint}
      scale={scale}
      onDone={onDone}
      style={typeVars("c", m.type)}
    >
      <span className="faint-shade" />
      <span className="faint-halo" />
      <div className="faint-mark" ref={mark}>
        <TypeMark type={m.type ?? "normal"} />
      </div>
      <p className="faint-words">
        <small>Fainted</small>
        <strong>{m.name}</strong>
        <span>{m.line}</span>
      </p>
    </Stage>
  );
}

/** The crack across an egg's middle, in a 100 x 100 box. */
const EGG_CRACK =
  "M4 52 L16 44 L26 55 L38 42 L50 54 L62 41 L74 53 L86 43 L96 51";

/** A Pokémon joins with no throw. An egg wobbles three times, cracks on the
 * last two and splits in its type's light; a Legendary's ball drops in,
 * wobbles three times and clicks shut in gold. Then the new teammate's
 * medallion lands, names itself and flies into the bag. */
function Join({ m, scale, onDone }: ViewProps<"join">) {
  const vessel = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const color = pokemonTypes[m.type ?? "normal"].light;
  const colors = m.hatched
    ? [color, "#ffffff", "#fff6e0"]
    : ["#ffe9a8", "#f2c94c", "#ffffff", color];
  useTimeline(
    [
      [
        1480,
        () =>
          at(vessel.current, m.hatched ? "shards" : "sparks", {
            count: m.hatched ? 18 : 46,
            power: m.hatched ? 0.8 : 1.1,
            colors: m.hatched ? ["#fff6e0", "#efe2c4", color] : colors,
          }),
      ],
      [1560, () => at(vessel.current, "confetti", { count: 30, colors })],
      [
        2300,
        () => {
          streamToChip(
            mark.current,
            "satchel",
            [color, "#ffe9a8", "#ffffff"],
            0.5 * scale,
          );
          void flyTo(mark.current, "satchel", { duration: 520 * scale });
          setGone(true);
        },
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="join"
      className={m.hatched ? "hatch" : "caught"}
      length={LENGTH.join}
      scale={scale}
      onDone={onDone}
      style={typeVars("c", m.type)}
    >
      <span className="join-shade" />
      <span className="join-light" />
      <div className="join-vessel" ref={vessel}>
        {m.hatched ? (
          <div className="egg">
            <span className="egg-top" />
            <span className="egg-bottom" />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d={EGG_CRACK} pathLength={1} />
            </svg>
          </div>
        ) : (
          <div className="mini-ball">
            <span className="top" />
            <span className="bottom" />
            <span className="button" />
          </div>
        )}
      </div>
      <div className={`join-mark${gone ? " gone" : ""}`} ref={mark}>
        <TypeMark type={m.type ?? "normal"} />
      </div>
      <p className="join-words">
        <small>{m.hatched ? "Hatched" : "Gotcha!"}</small>
        <strong>{m.name}</strong>
        <span>Joined the team.</span>
      </p>
    </Stage>
  );
}

/* --- A jinx --------------------------------------------------------------- */

/** A jinx laid: a scroll unrolls with the jinx's name and rule, a crimson
 * wax seal stamps onto it, it holds long enough to read across the table,
 * then rolls up into the strip's jinx chip. */
function JinxLaid({ m, scale, onDone }: ViewProps<"jinx">) {
  const seal = useRef<HTMLSpanElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  useTimeline(
    [
      [
        640,
        () => {
          at(seal.current, "streaks", {
            count: 14,
            colors: ["#ff6a5a", "#ffd2c4"],
          });
          at(seal.current, "dust", {
            count: 12,
            colors: ["#5a0a0688", "#2a040288"],
          });
        },
      ],
      [
        3020,
        () => {
          streamToChip(
            seal.current,
            "jinx",
            ["#c878ff", "#ff4a68", "#8a42d8"],
            0.46 * scale,
          );
          void flyTo(seal.current, "jinx", { duration: 460 * scale });
          setGone(true);
        },
      ],
    ],
    scale,
  );
  return (
    <Stage kind="jinx" length={LENGTH.jinx} scale={scale} onDone={onDone}>
      <span className="jinx-shade" />
      <div className={`jinx-scroll${gone ? " rolled" : ""}`} ref={scroll}>
        <small>{m.kicker}</small>
        <strong>{m.name}</strong>
        <span>{m.rule}</span>
        <span className={`jinx-seal${gone ? " gone" : ""}`} ref={seal}>
          <CrawlIcon name="jinx" theme={crawlTheme(m.packId)} />
        </span>
      </div>
    </Stage>
  );
}

/** A jinx lifted (its floor's boss fell): the scroll comes back, its seal
 * cracks in two and the paper burns away from the foot in embers. */
function JinxLifted({ m, scale, onDone }: ViewProps<"jinx">) {
  const scroll = useRef<HTMLDivElement>(null);
  /** Embers off the burning edge, `rise` of the way up from the foot. */
  const embers = (rise: number, count: number) => () => {
    const r = scroll.current?.getBoundingClientRect();
    if (!r) return;
    burst("embers", {
      x: r.left + r.width / 2,
      y: r.bottom - r.height * rise,
      count,
      power: 0.8,
      colors: ["#ffb347", "#ff6a1a", "#ffe9a8"],
    });
  };
  // The edge climbs from 32% to 62% of the moment (`jinx-burn`).
  useTimeline(
    [
      [LIFTED * 0.34, embers(0.1, 30)],
      [LIFTED * 0.44, embers(0.4, 26)],
      [LIFTED * 0.54, embers(0.75, 22)],
    ],
    scale,
  );
  return (
    <Stage
      kind="jinx"
      className="lifted"
      length={LIFTED}
      scale={scale}
      onDone={onDone}
    >
      <span className="jinx-shade" />
      {/* The seal sits outside the scroll: the burn's mask would clip it. */}
      <div className="jinx-wrap">
        <div className="jinx-scroll" ref={scroll}>
          <small>{m.kicker}</small>
          <strong>{m.name}</strong>
        </div>
        <span className="jinx-burnline" />
        <span className="jinx-seal">
          <i className="half left">
            <CrawlIcon name="jinx" theme={crawlTheme(m.packId)} />
          </i>
          <i className="half right">
            <CrawlIcon name="jinx" theme={crawlTheme(m.packId)} />
          </i>
        </span>
      </div>
      <p className="jinx-lifts">{m.rule}</p>
    </Stage>
  );
}

/* --- Doubles, the hidden room, push your luck, the last heart ----------- */

/** Where each face's pips sit on a 3 x 3 grid (1 to 6). */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** One die's face: pips for a d6, the number for anything else. */
function Face({ value, sides }: { value: number; sides: number }) {
  const pips = sides === 6 ? PIPS[value] : undefined;
  return (
    <span className="pair-die">
      {pips ? (
        Array.from({ length: 9 }, (_, i) => (
          <i key={i} className={pips.includes(i) ? "pip" : undefined} />
        ))
      ) : (
        <b>{value}</b>
      )}
    </span>
  );
}

/** Matching dice: two faces swing in from the sides and clack together over
 * the table, "Doubles!" stamps between them. Ambient: under 1.5 s, and the
 * next tap still reaches the card. */
function Doubles({ m, scale, onDone }: ViewProps<"doubles">) {
  const word = useRef<HTMLElement>(null);
  useTimeline(
    [
      [
        360,
        () =>
          at(word.current, "streaks", {
            count: 16,
            colors: m.win ? ["#fff3c4", "#f2c94c"] : ["#ffffff", "#e6c78e"],
          }),
      ],
      [380, () => at(word.current, "sparks", { count: 34, power: 0.9 })],
    ],
    scale,
  );
  const value = m.faces[0];
  return (
    <Stage
      kind="doubles"
      className={m.win ? "win" : ""}
      length={LENGTH.doubles}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <div className="pair-dice">
        <span className="pair-left">
          <Face value={value} sides={m.sides} />
        </span>
        <span className="pair-right">
          <Face value={value} sides={m.sides} />
        </span>
      </div>
      <strong className="pair-word" ref={word}>
        Doubles!
      </strong>
    </Stage>
  );
}

/** Behind the bookcase (Pub Crawl's hidden room): a bookcase fills the
 * table, shudders as something clicks, and swings open on its hinge into
 * warm light and dust, the room's name hanging in the doorway. Like a
 * boss's entrance, a tap on the card skips it and turns the card. */
function Door({ m, scale, onDone }: ViewProps<"door">) {
  const gap = useRef<HTMLSpanElement>(null);
  useTimeline(
    [
      [
        900,
        () =>
          at(gap.current, "dust", {
            count: 26,
            colors: ["#e8d4a866", "#bd945755", "#fff3c444"],
          }),
      ],
      [
        1150,
        () =>
          at(gap.current, "motes", {
            count: 26,
            colors: ["#ffe9a8", "#fff6d6"],
          }),
      ],
    ],
    scale,
  );
  const books = useRef(
    Array.from({ length: 4 }, (_, shelf) =>
      Array.from({ length: 9 }, (_, i) => {
        // A fixed pattern per shelf: no randomness in a view.
        const n = (shelf * 7 + i * 5) % 9;
        return { h: 70 + ((n * 37) % 28), tone: n % 5, lean: n === 3 };
      }),
    ),
  );
  return (
    <Stage
      kind="door"
      length={LENGTH.door}
      scale={scale}
      onDone={onDone}
      passTo=".game-card"
    >
      <span className="door-light" ref={gap} />
      <div className="door-room">
        <small>{m.kicker}</small>
        <strong>{m.title}</strong>
        {m.wanted && <span>{m.wanted}</span>}
      </div>
      <div className="bookcase">
        {books.current.map((shelf, i) => (
          <div className="shelf" key={i}>
            {shelf.map((b, j) => (
              <i
                key={j}
                className={`book tone-${b.tone}${b.lean ? " lean" : ""}`}
                style={{ height: `${b.h}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    </Stage>
  );
}

/** Push your luck. A pull banked: a stack of gold coins grows by one with
 * a clink, "Let it ride!"; ambient, and gone the moment the table rolls
 * again. The bank lost: the stack topples, its coins scatter, "Bust!". */
function Press({ m, scale, onDone }: ViewProps<"press">) {
  const stack = useRef<HTMLDivElement>(null);
  useTimeline(
    m.bust
      ? [[260, () => at(stack.current, "coins", { count: 28, power: 1.1 })]]
      : [[420, () => at(stack.current, "sparks", { count: 26, power: 0.7 })]],
    scale,
  );
  const coins = Math.max(1, Math.min(m.banked, 6));
  return (
    <Stage
      kind="press"
      className={m.bust ? "bust" : "ride"}
      length={LENGTH.press}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <div className="press-stack" ref={stack}>
        {Array.from({ length: coins }, (_, i) => (
          <i
            key={i}
            className={`press-coin${!m.bust && i === coins - 1 ? " new" : ""}`}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </div>
      <p className="press-words">
        <strong>{m.bust ? "Bust!" : "Let it ride!"}</strong>
        <small>
          {m.bust
            ? "The prizes are gone."
            : `${m.banked} banked · the next pull is harder`}
        </small>
      </p>
    </Stage>
  );
}

/** A heartbeat trace, in a 200 x 40 box: one beat, a long flat line, then
 * the beat that comes back. Drawn from 8% to 78% of the moment, so the
 * beats land at about 22% and 61%, where the heart beats (`moments.css`). */
const TRACE =
  "M0 20 H30 L35 20 L40 4 L46 36 L51 20 H140 L145 20 L150 2 L156 38 L161 20 H200";

/** Down to the last heart: the table goes dark, a lone heart beats once,
 * stops, the trace runs flat a beat too long, and then it beats again.
 * "By a thread." */
function Thread({ m, scale, onDone }: ViewProps<"thread">) {
  return (
    <Stage kind="thread" length={LENGTH.thread} scale={scale} onDone={onDone}>
      <span className="thread-shade" />
      <div className="thread-heart">
        <CrawlIcon
          name="heart"
          theme={crawlTheme(m.league ? "pokemon" : "dungeon")}
        />
      </div>
      <svg
        className="thread-trace"
        viewBox="0 0 200 40"
        preserveAspectRatio="none"
      >
        <path d={TRACE} pathLength={1} />
      </svg>
      <p className="thread-words">
        <strong>By a thread</strong>
        <span>{m.line}</span>
      </p>
    </Stage>
  );
}

/* --- The rival (Rivals Phase 5) ------------------------------------------ */

/** The rival walks in: their medallion slams down in their colour, their
 * name spelled out letter by letter, their ritual underneath. */
function RivalEnter({ m, scale, onDone }: ViewProps<"rival">) {
  const medal = useRef<HTMLDivElement>(null);
  const c = RIVAL_COLOURS[m.who];
  useTimeline(
    [
      [
        360,
        () =>
          at(medal.current, "shards", {
            count: 26,
            colors: c ? [c.light, c.deep, "#ffffff"] : undefined,
          }),
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="rival"
      className="rival-enter"
      length={RIVAL_BEAT.enter}
      scale={scale}
      onDone={onDone}
      style={rivalVars(m.who) as Record<string, string>}
    >
      <span className="rival-shade" />
      <div className="rival-medal-wrap" ref={medal}>
        <RivalMedal who={m.who} />
      </div>
      <small className="rival-kicker">Your rival</small>
      <strong className="rival-name">
        {[...m.name].map((ch, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {ch}
          </span>
        ))}
      </strong>
      <span className="rival-line">{m.line}</span>
    </Stage>
  );
}

/** A Do-Over: a stamp across the dice in the rival's colour, a shake. */
function RivalRedo({ m, scale, onDone }: ViewProps<"rival">) {
  return (
    <Stage
      kind="rival"
      className="rival-redo"
      length={RIVAL_BEAT.redo}
      scale={scale}
      onDone={onDone}
      style={rivalVars(m.who) as Record<string, string>}
    >
      <div className="redo-stamp">
        <small>{m.name}</small>
        <strong>Do-Over</strong>
      </div>
      <span className="rival-line">{m.line}</span>
    </Stage>
  );
}

/** A betrayal: the screen cracks, their medallion turns over cracked, and
 * "Et tu?" sweeps across. */
function RivalBetrayal({ m, scale, onDone }: ViewProps<"rival">) {
  const medal = useRef<HTMLDivElement>(null);
  useTimeline(
    [
      [
        420,
        () =>
          at(medal.current, "shards", {
            count: 30,
            colors: ["#5a0a06", "#2a0402", "#8a1a10"],
          }),
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="rival"
      className="rival-betrayal"
      length={RIVAL_BEAT.betrayal}
      scale={scale}
      onDone={onDone}
      style={rivalVars(m.who) as Record<string, string>}
    >
      <svg
        className="betrayal-cracks"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {CRACKS.map((d, i) => (
          <path key={i} d={d} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </svg>
      <div className="rival-medal-wrap betrayal-medal" ref={medal}>
        <RivalMedal who={m.who} cracked />
      </div>
      <strong className="betrayal-words">Et tu?</strong>
      <small className="rival-kicker">{m.name}</small>
      <span className="rival-line">{m.line}</span>
    </Stage>
  );
}

/** What changed hands with the rival flies between the satchel chip and
 * theirs (ambient; the news banner has the words). */
function RivalFly({ m, scale, onDone }: ViewProps<"rivalfly">) {
  const items = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const [from] = useState(() => {
    const chip = document
      .querySelector(`[data-fly="${m.to === "rival" ? "satchel" : "rival"}"]`)
      ?.getBoundingClientRect();
    return chip && chip.width > 0
      ? { left: chip.left + chip.width / 2, top: chip.top + chip.height / 2 }
      : null;
  });
  useTimeline(
    [
      [
        140,
        () => {
          void flyTo(items.current, m.to, { duration: 600 * scale });
          setGone(true);
        },
      ],
    ],
    scale,
  );
  return (
    <Stage
      kind="rivalfly"
      length={LENGTH.rivalfly}
      scale={scale}
      onDone={onDone}
      ambient
    >
      <div
        className={`rival-fly-items${gone ? " gone" : ""}`}
        ref={items}
        style={
          from
            ? { left: `${from.left}px`, top: `${from.top}px` }
            : { left: "50%", top: "40%" }
        }
      >
        {m.items.map((item, i) => (
          <CrawlIcon key={i} name={item} theme={crawlTheme("dungeon")} />
        ))}
      </div>
    </Stage>
  );
}
