import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  haptic,
  HAPTIC_DIRECT_SWITCH_ID,
  needsDirectTapOverlay,
} from "../app/haptics";
import type {
  SessionState,
  CardDefinition,
  DicePalette,
  Loot,
  Offer,
} from "../game/types";
import { diceResultText } from "../presentation/dice/result-text";
import { diceNotation, rollTarget } from "../game/dice";
import {
  awaitingCatch,
  thrownBall,
  awaitingChoice,
  awaitingOffer,
  awaitingPress,
  awaitingInvoice,
  awaitingRedo,
  settleDrinks,
  awaitingSpoils,
  fellingSwing,
  fellingVerdict,
  awaitingVerdict,
  canTakeOffer,
  ballNeed,
  ballsReady,
  type SpecialBall,
  canSendIn,
  partyTeam,
  spoilsOnWin,
  currentCard,
  cardMatchup,
  strikeOutcome,
  hitsNeeded,
  omenForm,
  formEffect,
} from "../game/engine";
import { describeChange } from "../game/omenText";
import type { Motion } from "../presentation/controller";
import { cardPacks } from "../presentation/packs";
import { CardFace } from "../components/Cards";
import {
  CardActions,
  CountdownLive,
  PointCountdown,
  TimerBlast,
  hasActions,
  useCardActions,
} from "../components/CardActions";
import {
  ExtrasSheet,
  FanPlaque,
  type Extra,
  UsePlaque,
  buildExtras,
  OfferPlaque,
  CatchPlaques,
  PressPlaques,
  RivalPlaques,
  rivalCounter,
  SpoilsButton,
  SpoilsSheet,
  usableItems,
} from "../components/Crawl";
import { crawlTheme } from "../components/crawlTheme";
import { extrasLayout, foldBranches } from "../components/extras";
import {
  ChoicePlaque,
  ChoiceSheet,
  choiceRows,
  choosesInSheet,
} from "../components/ChoiceSheet";
import { TypeMark } from "../components/LeagueMarks";
import { BallThrowStage } from "../components/BallThrow";
import { CrawlIcon } from "../components/Crawl";
import { BossTally, FelledStamp, useBossReturn } from "../components/Flourish";
import { useMoments } from "../components/moments/Director";
import { cardFinish } from "../components/moments/detect";
import { cardAccent } from "../components/cardAccent";
import { useAnnounce } from "../components/Announcer";
import { burst, stream } from "../components/moments/particles";
import {
  resolveCardAura,
  startCardAuraEmitter,
} from "../presentation/card-aura-fx";
import { reducedMotion } from "../presentation/motion";
import {
  dragToFlipAngle,
  evaluateDragFlip,
  evaluateSwipeDiscard,
  type DragSample,
} from "../presentation/card-physics";
import {
  setPointerTilt,
  startIdleFloat,
  subscribeTilt,
  type TiltSource,
} from "../presentation/gyro";
import { playSfx } from "../presentation/audio";
import {
  flashLight,
  propLightsFor,
  resolveLampRestDirection,
  subscribeFlashPulse,
} from "../presentation/lighting";
import { impulseAmbient } from "../components/AmbientCanvas";
import {
  isLandscapeViewport,
  LANDSCAPE_QUERY,
} from "../presentation/frame-surfaces";
import {
  applyTablePin,
  computeTablePin,
  getLiveTableGeometry,
  projectTableUvToScreen,
} from "../presentation/table-pin";
/** Dev-only: `?flip=native` turns the face culling below off (a device
 * experiment). Always false in a production build. */
const NATIVE_FLIP =
  import.meta.env.DEV &&
  new URLSearchParams(location.search).get("flip") === "native";
// A dice overlay that can't be fetched (offline before it was cached) must
// not strand a roll: the saved result goes straight to the card instead.
type DiceProps = ComponentProps<
  typeof import("../components/FullScreenDice").default
>;
/** A rare card's living foil (The Quest 2.1). */
const RareFoil = lazy(() => import("../components/RareFoil"));
const FullScreenDice = lazy(
  (): Promise<{ default: ComponentType<DiceProps> }> =>
    import("../components/FullScreenDice").catch(() => ({ default: NoDice })),
);
function NoDice({ roll, rolling, onReveal, onFinish }: DiceProps) {
  const callbacks = useRef({ onReveal, onFinish });
  useEffect(() => {
    callbacks.current = { onReveal, onFinish };
  });
  useEffect(() => {
    if (!roll) return;
    if (rolling) callbacks.current.onFinish();
    else callbacks.current.onReveal();
  }, [roll, rolling]);
  return null;
}
/** How long a boss's Felled stamp holds the spoils sheet back: its slam
 * (crawl.css, 120 ms delay + 520 ms) and a beat to read it. */
const STAMP_MS = 1100;

/** Tactile particle micro-burst (Phase 10); automatically quiet under Reduced
 * Motion or in hidden tabs. */
function emitBurst(
  preset: "sparks" | "coins" | "confetti" | "motes" | "flare" | "shockwave",
  options?: {
    x?: number;
    y?: number;
    count?: number;
    colors?: string[];
    power?: number;
    angle?: number;
    spread?: number;
    radius?: number;
    layer?: "over" | "under";
  },
) {
  if (reducedMotion()) return;
  burst(preset, options);
}

/** How thick the physical deck stack beneath the active card looks. */
function deckDepth(session: SessionState): "full" | "mid" | "low" | "last" {
  const remaining = session.quest?.party
    ? session.quest.finale.length - session.quest.step
    : session.config.limit !== null
      ? session.config.limit - session.discarded
      : Infinity;
  if (remaining <= 1) return "last";
  if (remaining <= 5) return "low";
  if (remaining <= 18) return "mid";
  return "full";
}

export function Play({
  session,
  motion,
  transition,
  finishingRoll = false,
  onTap,
  onChoose,
  onSettle,
  onSpend = () => {},
  onOffer = () => {},
  onCatch = () => {},
  onBall = () => {},
  onRelease = () => {},
  onSend = () => {},
  onSpoils = () => {},
  onKeepGear = () => {},
  onCashOut = () => {},
  onPress = () => {},
  onRedo = () => {},
  onRival = () => {},
  onRevealRoll,
  onFinish,
  renderFace,
  overlay = true,
  nightDice,
}: {
  session: SessionState;
  motion: Motion | null;
  transition: number;
  finishingRoll?: boolean;
  onTap: () => void;
  onChoose: (option: "skip" | "roll") => void;
  onSettle: (won: boolean, spoil?: number) => void;
  onSpend?: (item: Loot) => void;
  onOffer?: (index: number, branch?: number) => void;
  onCatch?: () => void;
  onBall?: (ball: SpecialBall) => void;
  onRelease?: () => void;
  onSend?: (id: string) => void;
  onSpoils?: (index: number) => void;
  onKeepGear?: () => void;
  onCashOut?: () => void;
  onPress?: () => void;
  /** Rivals Phase 2: the rival's Do-Over, and the table's answers to them
   * (pay off, drink, or pay an invoice with a heart or an item). */
  onRedo?: () => void;
  onRival?: (answer: "pay" | "drink" | "hush" | "heart" | "item") => void;
  onRevealRoll: () => void;
  onFinish: (id: number) => void;
  renderFace?: (card: CardDefinition) => ReactNode;
  overlay?: boolean;
  /** Matched 3D dice palette for Standard / Infinite Night Themes (Phase 6). */
  nightDice?: DicePalette;
}) {
  const card = currentCard(session),
    stageRef = useRef<HTMLDivElement>(null),
    ref = useRef<HTMLButtonElement>(null),
    choiceRef = useRef<HTMLDivElement>(null),
    drag = useRef<{
      id: number;
      x: number;
      y: number;
      t: number;
      moved: boolean;
      swiping: boolean;
      flipping: boolean;
      detent: boolean;
      samples: DragSample[];
    } | null>(null),
    suppressClickUntil = useRef(0);
  // A felling Won on a plaque beat (2026-11-01): the stamp lands first,
  // then the win is settled (or its trinket asked for).
  const [stamping, setStamping] = useState<{
    at: number;
    ask: boolean;
  } | null>(null);
  const stampingNow = stamping?.at === session.discarded;
  // The plaques arrive once the card has landed face up and leave with the
  // decision; the card itself takes no action while they are up.
  const choice = !motion && awaitingChoice(session) ? card.dice!.choice! : null;
  // A battle without dice: the table says whether it won. The plaques
  // leave while a felling Won's stamp lands.
  const inVerdict = awaitingVerdict(session);
  const verdict = !motion && inVerdict && !stampingNow;
  // A crawl's merchant or fork: one of its offers puts it aside.
  const offers = !motion && awaitingOffer(session) ? card.offers! : null;
  // A crawl's items that work on this card: a smoke bomb before a room fight,
  // a loaded die after a lost roll. They join the card's own plaques.
  const items =
    !motion && session.phase === "revealed" ? usableItems(session) : [];
  // A crawl's stamp on a boss's felling swing (display only): Felled in
  // Pub Crawl, Defeated in the League. A gym leader gets none: its badge
  // moment says it, louder (2026-11-01, owner: the stamp then the badge
  // "feels redundant. The stamp feels weaker so remove that").
  const theme = crawlTheme(session.quest?.packId);
  const flourish = theme.flourish;
  const badgeBoss =
    !!theme.words.badges &&
    !!card.quest &&
    card.quest === session.quest?.packId;
  const felledWord = flourish && !badgeBoss ? flourish.felled : undefined;
  const fells = !!felledWord && (fellingSwing(session) || stampingNow);
  // The stamp waits for a moment over the table (a natural 20) to finish,
  // so it is seen landing (2026-11-01).
  const { busy } = useMoments();
  const felled = fells && !busy;
  // A boss dealt again after a landed hit jolts and shows its tally.
  const returning = useBossReturn(session, card, !motion);
  // A boss's foil, and the glint its back gives as it is dealt.
  const finish = cardFinish(session, card);
  // The title band's colour: the type faced, the dragon, the rival, the
  // region (`cardAccent`).
  const accent = cardAccent(session, card);
  // Tactile reveal & coin-settle micro-bursts for special cards (Phase 10).
  const prevPhaseRef = useRef(session.phase);
  const prevReturnedRef = useRef(!!session.roll?.returned);
  useEffect(() => {
    const wasHidden = prevPhaseRef.current === "hidden";
    prevPhaseRef.current = session.phase;
    if (!wasHidden || session.phase !== "revealed") return;
    const rect = stageRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : undefined;
    const cy = rect ? rect.top + rect.height * 0.36 : undefined;
    const midY = rect ? rect.top + rect.height * 0.5 : undefined;
    // Every card flip nudges ambient motes and casts a soft tabletop glow.
    if (cx !== undefined && midY !== undefined) {
      impulseAmbient(cx, midY, 0, -90, Math.max(200, (rect?.width ?? 240) * 0.95));
      flashLight({
        x: cx,
        y: midY,
        color: finish === "prism" ? "#d6a4ff" : finish === "silver" ? "#b8dcff" : "#ffe2a4",
        intensity: finish ? 0.68 : 0.32,
        radius: finish ? 0.46 : 0.36,
        duration: finish ? 480 : 320,
      });
    }
    if (card.lastCall) {
      if (cx !== undefined && midY !== undefined) {
        emitBurst("shockwave", {
          x: cx,
          y: midY,
          radius: (rect?.width ?? 260) * 0.92,
          colors: ["#fff4c4", "#f5c84c"],
          layer: "under",
        });
      }
      emitBurst("flare", { x: cx, y: cy, colors: ["#fff4c4", "#f5c84c"] });
      emitBurst("confetti", {
        x: cx,
        y: cy,
        count: 34,
        colors: ["#fff4c4", "#f5c84c", "#e09a24", "#d94a54"],
        power: 0.78,
      });
      emitBurst("sparks", {
        x: cx,
        y: cy,
        count: 24,
        colors: ["#fff6d4", "#f5c84c", "#e6a832"],
        power: 0.7,
      });
    } else if (card.pot) {
      if (cx !== undefined && midY !== undefined) {
        emitBurst("shockwave", {
          x: cx,
          y: midY,
          radius: (rect?.width ?? 260) * 0.85,
          colors: ["#ffe090", "#ff6878"],
          layer: "under",
        });
      }
      emitBurst("flare", { x: cx, y: cy, colors: ["#ffe090", "#ff6878"] });
      emitBurst("sparks", {
        x: cx,
        y: cy,
        count: 20,
        colors: ["#ffe090", "#ff6878", "#f2b84b"],
        power: 0.62,
      });
    } else if (card.planted) {
      if (cx !== undefined && midY !== undefined) {
        emitBurst("shockwave", {
          x: cx,
          y: midY,
          radius: (rect?.width ?? 260) * 0.82,
          colors: ["#d8b4ff", "#98c8ff"],
          layer: "under",
        });
      }
      emitBurst("flare", { x: cx, y: cy, colors: ["#d8b4ff", "#98c8ff"] });
      emitBurst("sparks", {
        x: cx,
        y: cy,
        count: 22,
        colors: ["#d8b4ff", "#98c8ff", "#fff0ff"],
        power: 0.65,
      });
    } else if (card.secret) {
      emitBurst("motes", {
        x: cx,
        y: cy,
        count: 16,
        colors: ["#a8c8ff", "#d4e4ff", "#8aa4e8"],
        power: 0.55,
      });
    } else if (finish || card.encounter === "boss" || card.lairFight) {
      const foilColors =
        finish === "prism"
          ? ["#e2b8ff", "#8ee0ff", "#fff6d8"]
          : finish === "silver"
            ? ["#d6ecff", "#9ac4f8", "#ffffff"]
            : ["#fff2b8", "#f5c84c", "#e09a28"];
      if (cx !== undefined && midY !== undefined) {
        emitBurst("shockwave", {
          x: cx,
          y: midY,
          radius: (rect?.width ?? 260) * 0.94,
          colors: foilColors,
          layer: "under",
        });
      }
      if (finish) {
        emitBurst("flare", { x: cx, y: cy, colors: foilColors });
        emitBurst("sparks", {
          x: cx,
          y: cy,
          count: 18,
          colors: foilColors,
          power: 0.52,
        });
      }
    }
  }, [
    session.phase,
    card.id,
    card.lastCall,
    card.pot,
    card.planted,
    card.secret,
    card.encounter,
    card.lairFight,
    finish,
  ]);
  useEffect(() => {
    const returned = !!session.roll?.returned;
    const justSettled = !prevReturnedRef.current && returned;
    prevReturnedRef.current = returned;
    if (!justSettled || card.dice?.sides !== 2) return;
    const rect = stageRef.current?.getBoundingClientRect();
    emitBurst("sparks", {
      x: rect ? rect.left + rect.width / 2 : undefined,
      y: rect ? rect.top + rect.height * 0.45 : undefined,
      count: 18,
      colors: ["#fff4c4", "#f5c84c", "#e8b042"],
      power: 0.56,
    });
  }, [session.roll?.returned, card.dice?.sides]);
  useEffect(() => {
    if (!felled) return;
    const id = setTimeout(
      () => setStamped(session.discarded),
      reducedMotion() ? 0 : STAMP_MS,
    );
    return () => clearTimeout(id);
  }, [felled, session.discarded]);
  // A won boss or elite: its spoils, in a sheet that opens by itself and
  // reopens from the card's one plaque once closed (2026-10-25).
  const spoils = !motion && awaitingSpoils(session) ? card.spoils! : null;
  const [sheetClosed, setSheetClosed] = useState<number | null>(null);
  // On a boss's felling swing the sheet waits for the Felled stamp to
  // land (Pub Crawl, 2026-10-31); everything else opens it at once.
  const [stamped, setStamped] = useState<number | null>(null);
  const sheet =
    !!spoils &&
    sheetClosed !== session.discarded &&
    (!fells || stamped === session.discarded);
  // A push-your-luck win: cash out or go again.
  const press = !motion && awaitingPress(session);
  // Rivals Phase 2: a won roll the rival makes the table roll again, or
  // their invoice, holds the card until it is answered.
  const rivalHold =
    !motion && (awaitingRedo(session) || awaitingInvoice(session));
  // The League's team (2026-10-25): a beaten wild Pokémon to catch, and
  // teammates who can be sent in for this battle.
  const catching = !motion && awaitingCatch(session);
  // The bag's Great, Ultra and Master Balls (2026-11-01): with any, "Throw
  // a ball" opens a sheet to pick one, the Poké Ball first.
  const balls = motion ? [] : ballsReady(session);
  const ball = thrownBall(session);
  const senders = motion
    ? []
    : partyTeam(session.quest).filter((m) => canSendIn(session, m.id));
  // A win that fells a boss with spoils asks for the trinket first (Won on
  // a plaque beat): the draw it was asked on.
  const [asking, setAsking] = useState<number | null>(null);
  const settleRef = useRef(onSettle);
  useEffect(() => {
    settleRef.current = onSettle;
  });
  useEffect(() => {
    if (!stamping) return;
    const id = setTimeout(
      () => {
        // The stamp stays on the card and leaves with it.
        if (stamping.ask) setAsking(stamping.at);
        else settleRef.current(true);
      },
      reducedMotion() ? 0 : STAMP_MS,
    );
    return () => clearTimeout(id);
  }, [stamping]);
  // Once that card is gone the stamp is done with (an undo back onto it
  // shows the plaques again).
  useEffect(() => {
    if (stamping && stamping.at !== session.discarded) setStamping(null);
  }, [stamping, session.discarded]);
  // The tick goes with the tap itself: iOS ignores one from the stamp's
  // timer (app/haptics.ts).
  const won = () => {
    const ask = spoilsOnWin(session);
    const felling = !!(felledWord && fellingVerdict(session));
    haptic(felling ? "heavy" : "success");
    if (felling) setStamping({ at: session.discarded, ask });
    else if (ask) setAsking(session.discarded);
    else onSettle(true);
  };
  const ask = asking === session.discarded && !motion;
  const crawl = crawlTheme(session.quest?.packId);
  const catchOffer = card.offers?.findIndex((o) => o.catch) ?? -1;
  const [picking, setPicking] = useState<number | null>(null);
  const ballSheet = balls.length > 0 && picking === session.discarded;
  const ballRows: Extra[] = balls.length
    ? [
        {
          key: "poke",
          name: "Poké Ball",
          does: `needs ${card.catchRate}+`,
          mark: <CrawlIcon name="heart" theme={crawl} />,
          run: catchOffer >= 0 ? () => onOffer(catchOffer) : onCatch,
          plaque: null,
          long: false,
        },
        ...balls.map((b): Extra => ({
          key: b,
          name: crawl.loot[b].name,
          does:
            b === "master"
              ? "always catches"
              : `needs ${ballNeed(card.catchRate ?? 20, b)}+`,
          mark: <CrawlIcon name={b} theme={crawl} />,
          run: () => onBall(b),
          plaque: null,
          long: false,
        })),
      ]
    : [];
  const ballPicker = (
    <FanPlaque
      key="pick-ball"
      name="Throw a ball"
      under="pick a ball"
      icon="heart"
      count={ballRows.length}
      onOpen={() => {
        haptic("tap");
        setPicking(session.discarded);
      }}
      theme={crawl}
    />
  );
  useAnnounce(
    felled ? `${card.title}: ${felledWord!.toLowerCase()}.` : "",
    felled ? `felled-${session.discarded}` : null,
  );
  // Items and send-ins: on the card's foot when a few short ones fit,
  // otherwise behind one "Use" plaque and its sheet.
  const counter =
    motion || rivalHold ? undefined : rivalCounter(session, onRival);
  const extraList = buildExtras(crawl, {
    items,
    senders,
    onSpend,
    onSend,
    quest: session.quest,
    card,
    counter,
  });
  const layout = extrasLayout(extraList, !!verdict);
  const [using, setUsing] = useState<number | null>(null);
  const usingSheet = layout === "sheet" && using === session.discarded;
  const extraPlaques =
    layout === "inline" ? (
      extraList.map((e) => e.plaque)
    ) : layout === "sheet" ? (
      <UsePlaque
        count={extraList.length}
        onOpen={() => {
          haptic("tap");
          setUsing(session.discarded);
        }}
        theme={crawl}
      />
    ) : null;
  // A branching starter's evolution splits into one plaque per form; a line
  // names the form it brings next ("Ivysaur · drink 3").
  const form = omenForm(session.quest);
  const branches = form?.branches;
  const next = form?.next;
  const plaques = (offers ?? []).flatMap(
    (
      offer,
      i,
    ): {
      offer: Offer;
      i: number;
      branch?: { name: string; index: number };
    }[] =>
      offer.evolve && branches
        ? branches.map((name, index) => ({ offer, i, branch: { name, index } }))
        : offer.evolve && next
          ? [{ offer, i, branch: { name: next, index: 0 } }]
          : [{ offer, i, branch: undefined }],
  );
  // Never more than three across (2026-10-31): Eevee's three forms beside
  // Press B fold into one Evolve plaque that opens a sheet of forms.
  const evolveAt = (offers ?? []).findIndex((o) => o.evolve);
  const fold = foldBranches(plaques.length, branches?.length ?? 0);
  const [fanning, setFanning] = useState<number | null>(null);
  // The choice sheet (2026-11-15): a card whose plaques do something is
  // chosen from a sheet that says what each way costs and brings.
  const sheetChoice = !!offers && choosesInSheet(card);
  const choices = sheetChoice ? choiceRows(session, crawl) : [];
  const [choosingAt, setChoosingAt] = useState<number | null>(null);
  const choiceOpen = sheetChoice && choosingAt === session.discarded;
  const fanSheet = fold && fanning === session.discarded;
  const branchRows =
    fold && form && evolveAt >= 0
      ? form.card.evolves!.map((to, index) => {
          const words = crawl.omenWords;
          const now = formEffect(session.quest) ?? {};
          const base = (session.quest?.party?.max ?? 0) - (now.hearts ?? 0);
          return {
            key: `branch-${index}`,
            long: true,
            name: to.title,
            does: words ? describeChange(now, to.omen, words, base) : "",
            mark: to.type ? (
              <TypeMark type={to.type} />
            ) : (
              <CrawlIcon name="adventurer" theme={crawl} />
            ),
            run: () => onOffer?.(evolveAt, index),
            plaque: null,
          };
        })
      : [];
  // Secret and timed cards: plaques once the card has landed face up; a timed
  // card stays on the table until its time is up.
  const actions = useCardActions(
    card,
    // One state per dealt card, like the rotator below.
    `${session.discarded}-${card.id}`,
    stampingNow || ask,
  );
  const acting =
    !motion &&
    session.phase === "revealed" &&
    !inVerdict &&
    !rivalHold &&
    hasActions(card, actions);
  const blocked = acting && actions.blocking;
  const timedVerdict = verdict && card.timer?.kind === "countdown";
  const timedIdle = timedVerdict && actions.timer.phase === "idle";
  const timedRunning = timedVerdict && actions.timer.phase === "running";
  const timedHold =
    timedRunning && card.timer?.kind === "countdown" && !!card.timer.hold;
  // A lit fuse crawls round the card's edge; a blown one scorches it.
  const fuseCard = card.timer?.kind === "fuse" && session.phase === "revealed";
  const fuseLit = fuseCard && actions.timer.phase === "running";
  const fuseBlown = fuseCard && actions.timer.phase === "done";
  // Most Likely To: the table counts down and points together (2026-11-01).
  // Its face makes room for the plaque from the start of the turn (not only
  // once still), so the rules never sit under it or reflow as it lands.
  const likelyFace =
    card.id.startsWith("likely.") && session.phase === "revealed";
  const likely = likelyFace && !motion;
  const [counting, setCounting] = useState<number | null>(null);
  // WebKit can paint the reverse of a nested, clipped 3D face despite
  // backface-visibility. Cull by the actual rendered angle, not a timer, so
  // interrupted/reduced-motion turns cannot expose mirrored card text.
  useLayoutEffect(() => {
    // Device experiment (2026-11-16, dev server only): `?flip=native` leaves
    // both faces to backface-visibility, to see whether iOS 26 still paints
    // the mirrored face.
    if (NATIVE_FLIP) return;
    const el = ref.current;
    const rotator = el?.querySelector<HTMLElement>(".card-rotator");
    const front = el?.querySelector<HTMLElement>(".card-front");
    const back = el?.querySelector<HTMLElement>(".card-back");
    if (!rotator || !front || !back) return;
    let frame = 0;
    let live = true;
    const paint = () => {
      frame = 0;
      if (!live) return;
      const transform = getComputedStyle(rotator).transform;
      const frontFacing =
        motion === "flip"
          ? transform !== "none" && new DOMMatrixReadOnly(transform).m11 < 0
          : session.phase === "revealed";
      front.style.visibility = frontFacing ? "visible" : "hidden";
      back.style.visibility = frontFacing ? "hidden" : "visible";
      // Don't keep a per-frame loop alive on a hidden tab; resync on return.
      if (motion === "flip" && !document.hidden)
        frame = requestAnimationFrame(paint);
    };
    const onVisibility = () => {
      if (!document.hidden) paint();
    };
    paint();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session.phase, transition, motion]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !motion) return;
    const finish = (event: AnimationEvent) => {
      if (
        event.target === el &&
        event.animationName ===
          (
            {
              deal: "deal-in",
              flip: "lift-turn",
              discard: "discard",
              settle: "card-settle",
              complete: "celebration",
              // Roll completion is owned by the dice overlay, not a keyframe.
              roll: "dice-roll",
            } as const
          )[motion]
      )
        onFinish(transition);
    };
    el.addEventListener("animationend", finish);
    el.addEventListener("animationcancel", finish);
    return () => {
      el.removeEventListener("animationend", finish);
      el.removeEventListener("animationcancel", finish);
    };
  }, [transition, motion, onFinish]);
  const awaitingReveal =
    !!card.dice &&
    !!session.roll &&
    !session.roll.returned &&
    motion !== "roll";
  const plaqueBlocked =
    !!choice ||
    verdict ||
    !!offers ||
    !!spoils ||
    press ||
    rivalHold ||
    catching ||
    blocked;
  const canSwipeDiscard =
    session.phase === "revealed" &&
    !motion &&
    !plaqueBlocked &&
    !awaitingReveal &&
    !(card.dice && !session.roll?.returned);

  const canDragFlip = session.phase === "hidden" && !motion;
  const cardRectRef = useRef<DOMRect | null>(null);
  const tiltFrameRef = useRef(0);
  const pendingTiltRef = useRef<{ nx: number; ny: number } | null>(null);

  const applyTiltVars = (
    stage: HTMLDivElement,
    nx: number,
    ny: number,
    source: TiltSource,
  ) => {
    const isGyro = source === "gyro";
    const isIdle = source === "idle";
    const maxY = isGyro ? 4.8 : isIdle ? 5 : 5.5;
    const maxX = isGyro ? 4 : isIdle ? 4.2 : 4.6;
    const shiftX = isGyro ? 2 : isIdle ? 1 : 1.8;
    const shiftY = isGyro ? 1.5 : isIdle ? 0.8 : 1.4;
    const shadowX = isGyro ? 11 : isIdle ? 6 : 10;
    const shadowY = isGyro ? 8 : isIdle ? 5 : 8;
    const glareBoost = isGyro ? 0.56 : isIdle ? 0.24 : 0.48;
    const tx = -ny * maxX;
    const ty = nx * maxY;
    const mag = Math.min(1, Math.hypot(nx, ny));
    stage.classList.toggle("tilting", source !== "none" && mag > 0.015);
    stage.style.setProperty("--tilt-x", `${tx.toFixed(2)}deg`);
    stage.style.setProperty("--tilt-y", `${ty.toFixed(2)}deg`);
    stage.style.setProperty("--tilt-shift-x", `${(nx * shiftX).toFixed(1)}px`);
    stage.style.setProperty("--tilt-shift-y", `${(ny * shiftY).toFixed(1)}px`);
    stage.style.setProperty("--light-x", `${(50 + nx * 38).toFixed(1)}%`);
    stage.style.setProperty("--light-y", `${(50 + ny * 38).toFixed(1)}%`);
    stage.style.setProperty(
      "--glare-pos",
      `${(50 + (nx * 0.65 + ny * 0.45) * 48).toFixed(1)}%`,
    );
    stage.style.setProperty("--glare-alpha", `${(mag * glareBoost).toFixed(3)}`);
    stage.style.setProperty(
      "--edge-opacity",
      `${Math.min(0.36, Math.abs(nx) * 0.45).toFixed(2)}`,
    );
    stage.style.setProperty("--rim-x", `${(nx * 5).toFixed(2)}px`);
    stage.style.setProperty("--rim-y", `${(ny * 5).toFixed(2)}px`);
    stage.style.setProperty("--aura-opacity", `${(0.56 + mag * 0.36).toFixed(2)}`);
    stage.style.setProperty("--shadow-x", `${(-nx * shadowX).toFixed(1)}px`);
    stage.style.setProperty("--shadow-y", `${(19 - ny * shadowY).toFixed(1)}px`);
  };

  const clearTiltVars = (stage: HTMLDivElement) => {
    stage.classList.remove("tilting");
    stage.style.removeProperty("--tilt-x");
    stage.style.removeProperty("--tilt-y");
    stage.style.removeProperty("--tilt-shift-x");
    stage.style.removeProperty("--tilt-shift-y");
    stage.style.removeProperty("--light-x");
    stage.style.removeProperty("--light-y");
    stage.style.removeProperty("--glare-pos");
    stage.style.removeProperty("--glare-alpha");
    stage.style.removeProperty("--edge-opacity");
    stage.style.removeProperty("--rim-x");
    stage.style.removeProperty("--rim-y");
    stage.style.removeProperty("--aura-opacity");
    stage.style.removeProperty("--shadow-x");
    stage.style.removeProperty("--shadow-y");
  };

  const resetTilt = (keepDiscardStart = false) => {
    if (tiltFrameRef.current) {
      cancelAnimationFrame(tiltFrameRef.current);
      tiltFrameRef.current = 0;
    }
    pendingTiltRef.current = null;
    cardRectRef.current = null;
    const stage = stageRef.current;
    if (stage) {
      clearTiltVars(stage);
      stage.style.removeProperty("--flip-drag");
      stage.classList.remove("dragging", "flip-dragging");
      if (!keepDiscardStart) {
        stage.style.removeProperty("--discard-start-x");
        stage.style.removeProperty("--discard-start-y");
        stage.style.removeProperty("--discard-start-rot");
      }
    }
    const el = ref.current;
    if (el) {
      el.style.removeProperty("--drag-x");
      el.style.removeProperty("--drag-y");
      el.style.removeProperty("--drag-rot");
      const front = el.querySelector<HTMLElement>(".card-front");
      const back = el.querySelector<HTMLElement>(".card-back");
      if (front && back && !motion) {
        const revealed = session.phase === "revealed";
        front.style.visibility = revealed ? "visible" : "hidden";
        back.style.visibility = revealed ? "hidden" : "visible";
      }
    }
    setPointerTilt(null);
  };
  useLayoutEffect(() => {
    const syncPin = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const w = stage.offsetWidth || rect.width;
      const h = stage.offsetHeight || rect.height;
      const left = rect.left + (rect.width - w) / 2;
      const top = rect.top + (rect.height - h) / 2;
      const vw = window.innerWidth;
      const vh = Math.max(
        window.innerHeight,
        document.documentElement.clientHeight,
      );
      const landscape = isLandscapeViewport();
      const cardRect = { left, top, width: w, height: h };
      applyTablePin(
        computeTablePin({
          vw,
          vh,
          card: cardRect,
          landscape,
        }),
        { card: cardRect, vw, vh, landscape },
      );
      const sceneKey =
        document.querySelector<HTMLElement>(".atmosphere")?.dataset.scene ??
        null;
      const tableTheme = document.documentElement.dataset.table ?? null;
      const dir = resolveLampRestDirection(
        sceneKey,
        tableTheme,
        vw,
        vh,
        landscape,
      );
      const primaryAnchor = propLightsFor(sceneKey, tableTheme, landscape)[0];
      const lampPt = projectTableUvToScreen(
        primaryAnchor.u,
        primaryAnchor.yTop,
        getLiveTableGeometry(),
        vw,
        vh,
      );
      const rootStyle = document.documentElement.style;
      rootStyle.setProperty("--lamp-x", `${((lampPt.x / vw) * 100).toFixed(1)}%`);
      rootStyle.setProperty("--lamp-y", `${((lampPt.y / vh) * 100).toFixed(1)}%`);
      stage.style.setProperty("--rest-shadow-x", `${(-dir.dx * 7).toFixed(1)}px`);
      stage.style.setProperty("--rest-shadow-y", `${(18 - dir.dy * 4).toFixed(1)}px`);
      stage.style.setProperty("--rest-rim-x", `${(dir.dx * 3).toFixed(2)}px`);
      stage.style.setProperty("--rest-rim-y", `${(dir.dy * 3).toFixed(2)}px`);
      if (reducedMotion()) {
        stage.style.removeProperty("--rest-rim-alpha");
      } else {
        stage.style.setProperty("--rest-rim-alpha", "0.14");
      }
    };
    syncPin();
    const raf = requestAnimationFrame(syncPin);
    const ro =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(syncPin)
        : null;
    if (ro) {
      if (stageRef.current) ro.observe(stageRef.current);
      ro.observe(document.documentElement);
    }
    const mql =
      typeof matchMedia === "function" ? matchMedia(LANDSCAPE_QUERY) : null;
    mql?.addEventListener("change", syncPin);
    window.addEventListener("resize", syncPin, { passive: true });
    window.visualViewport?.addEventListener("resize", syncPin, {
      passive: true,
    });
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      mql?.removeEventListener("change", syncPin);
      window.removeEventListener("resize", syncPin);
      window.visualViewport?.removeEventListener("resize", syncPin);
      applyTablePin(null);
    };
  }, []);
  useEffect(() => {
    const clearRect = () => {
      cardRectRef.current = null;
    };
    window.addEventListener("resize", clearRect, { passive: true });
    return () => {
      window.removeEventListener("resize", clearRect);
      if (tiltFrameRef.current) cancelAnimationFrame(tiltFrameRef.current);
    };
  }, []);
  useEffect(() => {
    resetTilt(motion === "discard");
    drag.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.discarded, session.phase, motion]);
  // Subscribe to gyroscope & Balatro-style organic idle float while card is still.
  useEffect(() => {
    if (motion || reducedMotion()) return;
    const unsub = subscribeTilt(({ nx, ny }, source) => {
      const stage = stageRef.current;
      if (!stage || drag.current?.swiping || drag.current?.flipping) return;
      applyTiltVars(stage, nx, ny, source);
    });
    const stopFloat =
      session.phase === "revealed"
        ? startIdleFloat(() => {
            /* subscribeTilt above writes CSS vars directly */
          })
        : () => {};
    return () => {
      unsub();
      stopFloat();
    };
  }, [session.phase, motion]);

  // Reflect live tabletop point-light flashes (Nat 20, fuse sparks, dice slam,
  // Poké Ball LED) across the card bezel and gilded edges even when lying flat.
  useEffect(() => {
    if (reducedMotion()) return;
    const clear = (stage: HTMLDivElement | null) => {
      if (!stage) return;
      stage.style.removeProperty("--flash-color");
      stage.style.removeProperty("--flash-alpha");
      stage.style.removeProperty("--flash-rim-x");
      stage.style.removeProperty("--flash-rim-y");
    };
    const stageEl = stageRef.current;
    const unsub = subscribeFlashPulse((pulse) => {
      const stage = stageRef.current;
      if (!stage || !pulse || pulse.intensity <= 0.02) {
        clear(stage);
        return;
      }
      const r = stage.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = pulse.x - cx;
      const dy = pulse.y - cy;
      const len = Math.hypot(dx, dy);
      const nx = len > 4 ? dx / len : 0;
      const ny = len > 4 ? dy / len : 0;
      stage.style.setProperty("--flash-color", pulse.color);
      stage.style.setProperty(
        "--flash-alpha",
        Math.min(0.85, pulse.intensity * 0.62).toFixed(3),
      );
      stage.style.setProperty("--flash-rim-x", `${(nx * 6).toFixed(2)}px`);
      stage.style.setProperty("--flash-rim-y", `${(ny * 6).toFixed(2)}px`);
    });
    return () => {
      unsub();
      clear(stageEl);
    };
  }, []);

  // Persistent low-rate under-card aura along outer rails for high-stakes cards.
  const cardAura = resolveCardAura(session, card);
  const auraKey = cardAura
    ? `${cardAura.kind}:${cardAura.level}:${cardAura.enraged ? 1 : 0}:${cardAura.colors.join(",")}`
    : "";
  useEffect(() => {
    if (session.phase !== "revealed" || motion || !cardAura) return;
    return startCardAuraEmitter(
      () => stageRef.current?.getBoundingClientRect() ?? null,
      cardAura,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.phase, motion, card.id, auraKey]);

  const auraTone =
    finish === "prism"
      ? "prism"
      : finish === "gold"
        ? "gold"
        : finish === "silver"
          ? "silver"
          : accent
            ? "accent"
            : null;

  return (
    <>
      <section className="table">
        <span className="sr-only" role="status" aria-live="polite">
          {session.phase === "revealed" &&
          session.roll?.returned &&
          motion === "settle"
            ? `Rolled ${session.roll.values.join(" plus ")}${
                session.roll.values.length > 1
                  ? `, total ${session.roll.total}`
                  : ""
              }. ${diceResultText(card, session.roll)}`
            : ""}
        </span>
        <div
          ref={stageRef}
          data-deck={deckDepth(session)}
          data-aura={auraTone ?? undefined}
          className={`card-stage ${motion ?? ""} ${returning ? "boss-return" : ""} ${choice || verdict || offers || spoils || press || rivalHold || catching || acting || likelyFace || extraList.length > 0 ? "choosing" : ""}`}
        >
          {auraTone && session.phase === "revealed" && (
            <div className={`card-aura aura-${auraTone}`} aria-hidden="true" />
          )}
          <div className="deck-under" aria-hidden="true" />
          <button
            ref={ref}
            className={`game-card ${session.phase === "revealed" ? "face" : "back"}`}
            onPointerEnter={() => {
              if (ref.current)
                cardRectRef.current = ref.current.getBoundingClientRect();
            }}
            onPointerDown={(event) => {
              if (motion || reducedMotion()) return;
              if (event.button && event.button !== 0) return;
              if (ref.current)
                cardRectRef.current = ref.current.getBoundingClientRect();
              const now = performance.now();
              drag.current = {
                id: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                t: now,
                moved: false,
                swiping: false,
                flipping: false,
                detent: false,
                samples: [{ x: event.clientX, y: event.clientY, t: now }],
              };
            }}
            onPointerMove={(event) => {
              if (motion || reducedMotion()) return;
              const stage = stageRef.current;
              const el = ref.current;
              if (!stage || !el) return;
              // Vivid 3D tilt-to-inspect on both face-down and revealed cards.
              const active = drag.current;
              if (
                !active?.swiping &&
                !active?.flipping &&
                (event.pointerType === "mouse" || active?.id === event.pointerId)
              ) {
                const r =
                  cardRectRef.current ??
                  (cardRectRef.current = el.getBoundingClientRect());
                if (r.width > 0 && r.height > 0) {
                  const nx = Math.max(
                    -1,
                    Math.min(
                      1,
                      ((event.clientX - r.left) / r.width - 0.5) * 2,
                    ),
                  );
                  const ny = Math.max(
                    -1,
                    Math.min(
                      1,
                      ((event.clientY - r.top) / r.height - 0.5) * 2,
                    ),
                  );
                  pendingTiltRef.current = { nx, ny };
                  if (!tiltFrameRef.current) {
                    tiltFrameRef.current = requestAnimationFrame(() => {
                      tiltFrameRef.current = 0;
                      const tilt = pendingTiltRef.current;
                      if (!tilt || !stageRef.current) return;
                      setPointerTilt(tilt);
                    });
                  }
                }
              }
              if (!active || active.id !== event.pointerId) return;
              const now = performance.now();
              active.samples.push({ x: event.clientX, y: event.clientY, t: now });
              if (active.samples.length > 8) active.samples.shift();
              const dx = event.clientX - active.x;
              const dy = event.clientY - active.y;
              if (!active.moved && Math.hypot(dx, dy) > 14) active.moved = true;

              // Interactive drag-to-flip on a face-down card.
              if (canDragFlip) {
                if (
                  !active.flipping &&
                  Math.abs(dx) > 18 &&
                  Math.abs(dx) > Math.abs(dy) * 1.4
                ) {
                  active.flipping = true;
                  stage.classList.add("flip-dragging");
                  try {
                    el.setPointerCapture(event.pointerId);
                  } catch {
                    /* synthetic pointer */
                  }
                }
                if (active.flipping) {
                  const r =
                    cardRectRef.current ??
                    (cardRectRef.current = el.getBoundingClientRect());
                  const angle = dragToFlipAngle(dx, r.width);
                  const signed = dx < 0 ? -angle : angle;
                  stage.style.setProperty("--flip-drag", `${signed.toFixed(1)}deg`);
                  // Tactile midpoint detent as the card tips past 90deg.
                  const pastHalf = angle > 90;
                  if (pastHalf && !active.detent) {
                    active.detent = true;
                    haptic("tick");
                  } else if (!pastHalf && active.detent) {
                    active.detent = false;
                  }
                  // Keep WebKit backface culling accurate at 90deg during drag.
                  const front = el.querySelector<HTMLElement>(".card-front");
                  const back = el.querySelector<HTMLElement>(".card-back");
                  if (front && back) {
                    front.style.visibility = pastHalf ? "visible" : "hidden";
                    back.style.visibility = pastHalf ? "hidden" : "visible";
                  }
                }
                return;
              }

              if (!canSwipeDiscard) return;
              if (
                !active.swiping &&
                Math.abs(dx) > 24 &&
                Math.abs(dx) > Math.abs(dy) * 1.65
              ) {
                active.swiping = true;
                stage.classList.add("dragging");
                try {
                  el.setPointerCapture(event.pointerId);
                } catch {
                  /* synthetic pointer */
                }
              }
              if (active.swiping) {
                el.style.setProperty("--drag-x", `${dx.toFixed(1)}px`);
                el.style.setProperty(
                  "--drag-y",
                  `${(dy * 0.22).toFixed(1)}px`,
                );
                el.style.setProperty(
                  "--drag-rot",
                  `${Math.max(-14, Math.min(14, dx * 0.058)).toFixed(2)}deg`,
                );
                // Tactile threshold detent when pulled past the discard line.
                const pastSwipe = Math.abs(dx) >= 84;
                if (pastSwipe && !active.detent) {
                  active.detent = true;
                  haptic("tick");
                } else if (!pastSwipe && active.detent) {
                  active.detent = false;
                }
              }
            }}
            onPointerUp={(event) => {
              const active = drag.current;
              if (!active || active.id !== event.pointerId) return;
              const dx = event.clientX - active.x;
              const dy = event.clientY - active.y;
              const now = performance.now();
              active.samples.push({ x: event.clientX, y: event.clientY, t: now });
              drag.current = null;

              if (active.flipping && canDragFlip) {
                const r =
                  cardRectRef.current ??
                  (cardRectRef.current =
                    ref.current?.getBoundingClientRect() ?? null);
                const angle = dragToFlipAngle(dx, r?.width ?? 300);
                const vx =
                  active.samples.length >= 2
                    ? (active.samples[active.samples.length - 1].x -
                        active.samples[0].x) /
                      Math.max(
                        1,
                        active.samples[active.samples.length - 1].t -
                          active.samples[0].t,
                      )
                    : 0;
                suppressClickUntil.current = now + 250;
                resetTilt();
                if (evaluateDragFlip(angle, vx)) {
                  haptic("flip");
                  onTap();
                }
                return;
              }

              const verdict =
                active.swiping && canSwipeDiscard
                  ? evaluateSwipeDiscard(dx, active.samples)
                  : null;
              if (verdict?.commit) {
                suppressClickUntil.current = now + 250;
                const stage = stageRef.current;
                if (stage) {
                  const rot = Math.max(-14, Math.min(14, dx * 0.058));
                  stage.style.setProperty("--discard-dir", String(verdict.dir));
                  stage.style.setProperty(
                    "--discard-start-x",
                    `${dx.toFixed(1)}px`,
                  );
                  stage.style.setProperty(
                    "--discard-start-y",
                    `${(dy * 0.22).toFixed(1)}px`,
                  );
                  stage.style.setProperty(
                    "--discard-start-rot",
                    `${rot.toFixed(2)}deg`,
                  );
                }
                resetTilt(true);
                const r = stage?.getBoundingClientRect();
                if (r) {
                  const sx = r.left + r.width / 2;
                  const sy = r.top + r.height / 2;
                  impulseAmbient(
                    sx,
                    sy,
                    verdict.dir * Math.min(260, Math.max(120, Math.abs(verdict.vx) * 240)),
                    -40,
                    Math.max(240, r.width * 0.9),
                  );
                  emitBurst("sparks", {
                    x: sx + verdict.dir * r.width * 0.25,
                    y: sy,
                    count: 9,
                    colors: ["#fff4d0", "#f2c96a", "#ffe6a8"],
                    power: 0.42,
                    angle: verdict.dir > 0 ? 0 : Math.PI,
                    spread: 0.85,
                  });
                  flashLight({
                    x: sx + verdict.dir * r.width * 0.35,
                    y: sy,
                    color: "#ffe2a0",
                    intensity: 0.36,
                    radius: 0.32,
                    duration: 280,
                  });
                }
                playSfx({
                  kind: "discard",
                  velocity: Math.min(1.8, Math.max(0.6, Math.abs(verdict.vx) * 1.4)),
                  pan: verdict.dir * 0.45,
                });
                haptic("discard");
                onTap();
              } else {
                if (active.swiping || active.moved)
                  suppressClickUntil.current = now + 250;
                resetTilt();
              }
            }}
            onPointerCancel={() => {
              drag.current = null;
              resetTilt();
            }}
            onPointerLeave={(event) => {
              if (
                event.pointerType === "mouse" &&
                !drag.current?.swiping &&
                !drag.current?.flipping
              )
                resetTilt();
            }}
            onClick={(event) => {
              if (
                event.detail !== 0 &&
                performance.now() < suppressClickUntil.current
              ) {
                suppressClickUntil.current = 0;
                return;
              }
              suppressClickUntil.current = 0;
              stageRef.current?.style.removeProperty("--discard-dir");
              stageRef.current?.style.removeProperty("--discard-start-x");
              stageRef.current?.style.removeProperty("--discard-start-y");
              stageRef.current?.style.removeProperty("--discard-start-rot");
              if (plaqueBlocked) {
                haptic("warning");
                // Point at the plaques instead of acting on a stray tap.
                if (!reducedMotion())
                  choiceRef.current?.animate(
                    [
                      { transform: "scale(1)" },
                      { transform: "scale(1.05)" },
                      { transform: "scale(1)" },
                    ],
                    { duration: 240, easing: "ease-out" },
                  );
              } else if (!awaitingReveal) {
                if (stageRef.current) clearTiltVars(stageRef.current);
                if (!motion) {
                  if (session.phase === "hidden") haptic("flip");
                  else if (card.dice && !session.roll) haptic("roll");
                  else haptic("discard");
                } else if (motion === "roll") {
                  haptic("tap");
                }
                onTap();
              }
            }}
            aria-disabled={
              !!choice ||
              verdict ||
              !!offers ||
              !!spoils ||
              press ||
              rivalHold ||
              catching ||
              blocked ||
              (!!motion && motion !== "roll") ||
              (!!card.dice &&
                !!session.roll &&
                !session.roll.returned &&
                motion !== "roll")
            }
            aria-label={
              session.phase === "hidden"
                ? "Reveal card"
                : choice
                  ? `${card.title}. ${card.rules} Choose ${choice.skip} or ${choice.roll}.`
                  : verdict
                    ? timedIdle
                      ? `${card.title}. ${card.rules} Start the clock.`
                      : timedHold
                        ? `${card.title}. ${card.rules} Hold until time is up, or choose Lost.`
                        : `${card.title}. ${actions.shown === "end" && card.timer ? card.timer.end : card.rules} Choose Won or Lost.`
                    : offers
                      ? `${card.title}. ${card.rules} Choose ${offers.map((o) => o.label).join(", or ")}.`
                      : spoils
                        ? `${card.title}. ${diceResultText(card, session.roll!)} Take a trinket: ${spoils.map((b) => b.name).join(", or ")}.`
                        : press
                          ? `${card.title}. ${diceResultText(card, session.roll!)} Cash out or go again.`
                          : rivalHold
                            ? awaitingInvoice(session)
                              ? `${card.title}. ${card.rules} Pay the invoice: a heart or an item.`
                              : `${card.title}. ${diceResultText(card, session.roll!)} Your rival wants it rolled again.`
                            : catching
                              ? `${card.title}. Beaten. ${card.catchRate ? "Throw a ball, or let it go." : "Catch it, or let it go."}`
                              : ball
                                ? `${card.title}. Threw a ${ball.face}, needed ${ball.need}. ${ball.caught ? "Caught." : "It got away."} ${ball.line} Tap to put this card aside.`
                                : blocked
                                  ? `${card.title}. ${card.rules} ${card.timer!.kind === "fuse" ? "Light the fuse" : "Start the clock"}, or skip it.`
                                  : actions.shown === "end"
                                    ? `${card.title}. ${card.timer!.end} Tap to put this card aside.`
                                    : card.dice && !session.roll?.returned
                                      ? session.roll
                                        ? motion === "roll"
                                          ? "Finish dice roll"
                                          : "Revealing dice result"
                                        : `Roll ${diceNotation(card.dice)}. ${card.rules}`
                                      : `${card.title}. ${session.roll?.returned ? `Rolled ${session.roll.total}. ${diceResultText(card, session.roll)}` : card.rules} ${cardPacks(
                                          card.id,
                                          session.config.packIds,
                                        )
                                          .map((pack) => pack.title)
                                          .join(
                                            ", ",
                                          )}. Tap to put this card aside.`
            }
          >
            <span
              className="card-rotator"
              // One rotator per dealt card. A quest finale deals its cards
              // without moving the deck, so cycle and position repeat; reusing
              // the face-up rotator would visibly turn it back over.
              key={session.discarded}
            >
              <span className="card-edge card-edge-l" aria-hidden="true" />
              <span className="card-edge card-edge-r" aria-hidden="true" />
              <span
                className={`card-surface card-back${finish && session.phase === "hidden" ? ` foil-teaser foil-${finish}` : ""}`}
                aria-hidden="true"
              >
                {needsDirectTapOverlay() && (
                  <label
                    htmlFor={HAPTIC_DIRECT_SWITCH_ID}
                    className="haptic-hit haptic-card-back"
                    aria-hidden="true"
                  />
                )}
                <span className="card-flash-rim" aria-hidden="true" />
              </span>
              <span
                className="card-surface card-front"
                aria-hidden={session.phase !== "revealed"}
              >
                {renderFace ? (
                  renderFace(card)
                ) : (
                  <CardFace
                    card={card}
                    packIds={session.config.packIds}
                    roll={session.roll}
                    shown={session.phase === "revealed" ? actions.shown : null}
                    party={session.quest?.party}
                    quest={session.quest}
                    hits={hitsNeeded(session.quest, card)}
                    target={
                      session.quest?.party ? rollTarget(session, card) : null
                    }
                    crawl={crawl}
                    matchup={cardMatchup(session.quest, card)}
                    strike={strikeOutcome(session.quest, card)}
                    ball={ball}
                    finish={finish}
                    accent={accent}
                    hapticTarget
                  />
                )}
                {finish && session.phase === "revealed" && (
                  <Suspense fallback={null}>
                    <RareFoil finish={finish} />
                  </Suspense>
                )}
                {fuseLit && (
                  <span className="fuse-border" aria-hidden="true">
                    <i />
                  </span>
                )}
                {fuseBlown && (
                  <span className="card-scorch" aria-hidden="true" />
                )}
                {felled && <FelledStamp word={felledWord!} />}
                {returning && <BossTally {...returning} />}
                <span className="card-flash-rim" aria-hidden="true" />
              </span>
            </span>
          </button>
          {likely && !acting && (
            <div
              className="card-choice plaques-1 point-plaque"
              role="group"
              aria-label="Count it down"
            >
              <button
                type="button"
                className="card-choice-option roll"
                onClick={() => {
                  haptic("roll");
                  setCounting(session.discarded);
                }}
              >
                Count it down
                <small>3, 2, 1, point</small>
              </button>
            </div>
          )}
          {counting === session.discarded && (
            <PointCountdown onDone={() => setCounting(null)} />
          )}
          {acting && (
            <CardActions
              card={card}
              actions={actions}
              groupRef={choiceRef}
              onSkip={() => {
                haptic("discard");
                onTap();
              }}
            />
          )}
          {verdict && (() => {
            const extrasCount =
              layout === "none" ? 0 : layout === "sheet" ? 1 : extraList.length;
            const lost = () => {
              haptic("error");
              onSettle(false);
            };
            if (timedIdle)
              return (
                <div
                  ref={choiceRef}
                  className={`card-choice verdict timed-idle plaques-${1 + extrasCount}`}
                  role="group"
                  aria-label="Start the clock"
                >
                  <button
                    className="card-choice-option roll"
                    onClick={actions.start}
                  >
                    Start the clock
                    <small>
                      {(card.timer as { seconds: number }).seconds} seconds
                    </small>
                  </button>
                  {extraPlaques}
                </div>
              );
            if (timedRunning)
              return (
                <div
                  ref={choiceRef}
                  className={`card-choice verdict timed-running plaques-${timedHold ? 2 : 3}`}
                  role="group"
                  aria-label={
                    timedHold ? "Hold until time is up" : "Did you win?"
                  }
                >
                  <CountdownLive remaining={actions.remaining} />
                  {!timedHold && (
                    <button className="card-choice-option won" onClick={won}>
                      Won
                    </button>
                  )}
                  <button className="card-choice-option lost" onClick={lost}>
                    Lost
                  </button>
                </div>
              );
            return (
              <div
                ref={choiceRef}
                className={`card-choice verdict plaques-${2 + (timedVerdict ? 0 : extrasCount)}`}
                role="group"
                aria-label="Did you win?"
              >
                <button className="card-choice-option won" onClick={won}>
                  Won
                </button>
                <button className="card-choice-option lost" onClick={lost}>
                  Lost
                </button>
                {!timedVerdict && extraPlaques}
              </div>
            );
          })()}
          {catching && (
            <div
              ref={choiceRef}
              className="card-choice offers catch plaques-2"
              role="group"
              aria-label="Catch it"
            >
              <CatchPlaques
                session={session}
                onCatch={onCatch}
                onRelease={onRelease}
                theme={crawl}
                picker={balls.length ? ballPicker : undefined}
              />
            </div>
          )}
          {sheetChoice && (
            <div
              ref={choiceRef}
              className="card-choice offers choose plaques-1"
              role="group"
              aria-label="Your choice"
            >
              <ChoicePlaque
                rows={choices}
                onOpen={() => {
                  haptic("tap");
                  setChoosingAt(session.discarded);
                }}
              />
            </div>
          )}
          {offers && !sheetChoice && fold && (
            <div
              ref={choiceRef}
              className={`card-choice offers plaques-${offers.length}`}
              role="group"
              aria-label="Your choice"
            >
              {offers.map((offer, i) =>
                offer.evolve ? (
                  <FanPlaque
                    key={i}
                    name="Evolve"
                    under={offer.label.split(" · ")[1] ?? offer.label}
                    icon="adventurer"
                    count={branchRows.length}
                    onOpen={() => {
                      haptic("tap");
                      setFanning(session.discarded);
                    }}
                    theme={crawl}
                  />
                ) : (
                  <OfferPlaque
                    key={i}
                    offer={offer}
                    index={i}
                    can={canTakeOffer(session, i)}
                    onTake={onOffer}
                    theme={crawl}
                    debt={settleDrinks(session.quest)}
                    quest={session.quest}
                  />
                ),
              )}
            </div>
          )}
          {offers && !sheetChoice && !fold && (
            <div
              ref={choiceRef}
              className={`card-choice offers plaques-${plaques.length}`}
              role="group"
              aria-label="Your choice"
            >
              {plaques.map(({ offer, i, branch }) =>
                offer.catch && balls.length ? (
                  ballPicker
                ) : (
                  <OfferPlaque
                    key={`${i}-${branch?.index ?? ""}`}
                    offer={offer}
                    index={i}
                    can={canTakeOffer(session, i)}
                    onTake={onOffer}
                    theme={crawl}
                    debt={settleDrinks(session.quest)}
                    quest={session.quest}
                    branch={branch}
                  />
                ),
              )}
            </div>
          )}
          {spoils && (
            <div
              ref={choiceRef}
              className="card-choice offers spoils plaques-1"
              role="group"
              aria-label="Take a trinket"
            >
              <SpoilsButton
                onOpen={() => {
                  haptic("tap");
                  setSheetClosed(null);
                }}
                theme={crawl}
              />
            </div>
          )}
          {press && (
            <div
              ref={choiceRef}
              className="card-choice offers press plaques-2"
              role="group"
              aria-label="Cash out or go again"
            >
              <PressPlaques
                session={session}
                onCashOut={() => {
                  const rect = stageRef.current?.getBoundingClientRect();
                  emitBurst("coins", {
                    x: rect ? rect.left + rect.width / 2 : undefined,
                    y: rect ? rect.top + rect.height * 0.55 : undefined,
                    count: 28,
                    power: 0.78,
                  });
                  onCashOut();
                }}
                onPress={() => {
                  const rect = stageRef.current?.getBoundingClientRect();
                  const fromX = rect
                    ? rect.left + rect.width / 2
                    : window.innerWidth / 2;
                  const fromY = rect
                    ? rect.top + rect.height * 0.5
                    : window.innerHeight * 0.5;
                  emitBurst("sparks", {
                    x: fromX,
                    y: fromY,
                    count: 18,
                    colors: ["#ffe498", "#ff7078", "#f2b84b"],
                    power: 0.62,
                  });
                  const ribbon = document
                    .querySelector<HTMLElement>(".card-ribbon")
                    ?.getBoundingClientRect();
                  if (ribbon && ribbon.width > 0 && !reducedMotion()) {
                    const toX = ribbon.left + ribbon.width / 2;
                    const toY = ribbon.top + ribbon.height / 2;
                    stream({
                      fromX,
                      fromY,
                      toX,
                      toY,
                      count: 12,
                      colors: ["#ffe498", "#f5c84c", "#ff7078", "#ffffff"],
                      duration: 0.48,
                      onArrive: () => {
                        flashLight({
                          x: toX,
                          y: toY,
                          color: "#ffe498",
                          intensity: 0.72,
                          radius: 0.3,
                          duration: 320,
                        });
                        emitBurst("sparks", {
                          x: toX,
                          y: toY,
                          count: 10,
                          colors: ["#ffe498", "#ffffff"],
                          power: 0.28,
                        });
                      },
                    });
                  }
                  onPress();
                }}
                theme={crawl}
              />
            </div>
          )}
          {rivalHold && (
            <div
              ref={choiceRef}
              className="card-choice offers press rival-hold plaques-2"
              role="group"
              aria-label={
                awaitingInvoice(session) ? "Pay the invoice" : "Your rival"
              }
            >
              <RivalPlaques
                session={session}
                onRedo={onRedo}
                onRival={onRival}
                theme={crawl}
              />
            </div>
          )}
          {!inVerdict &&
            !choice &&
            !acting &&
            !spoils &&
            !press &&
            !rivalHold &&
            !catching &&
            extraList.length > 0 && (
              <div
                ref={choiceRef}
                className={`card-choice items plaques-${layout === "sheet" ? 1 : extraList.length}`}
                role="group"
                aria-label="Satchel"
              >
                {extraPlaques}
              </div>
            )}
          {choice && (
            <div
              ref={choiceRef}
              className="card-choice"
              role="group"
              aria-label="Your choice"
            >
              <button
                className="card-choice-option skip"
                onClick={() => onChoose("skip")}
              >
                {choice.skip}
              </button>
              <button
                className="card-choice-option roll"
                aria-label={`${choice.roll}: roll ${diceNotation(card.dice!)}`}
                onClick={() => onChoose("roll")}
              >
                {choice.roll}
                <small>{diceNotation(card.dice!)}</small>
              </button>
            </div>
          )}
        </div>
      </section>
      <span className="sr-only" role="status" aria-live="assertive">
        {actions.shown === "secret"
          ? `Secret: ${card.secret}`
          : actions.shown === "end"
            ? `${card.timer!.kind === "fuse" ? "Boom" : "Time"}. ${card.timer!.end}`
            : ""}
      </span>
      {session.phase === "revealed" && !stampingNow && !ask && (
        <TimerBlast card={card} actions={actions} />
      )}
      {overlay &&
        session.phase === "revealed" &&
        card.dice &&
        !session.roll?.returned &&
        (!motion || motion === "roll") && (
          <Suspense fallback={null}>
            <FullScreenDice
              card={card}
              roll={session.roll}
              rolling={motion === "roll"}
              finishing={finishingRoll}
              onTap={onTap}
              onReveal={onRevealRoll}
              onFinish={() => onFinish(transition)}
              palette={form?.palette ?? nightDice}
            />
          </Suspense>
        )}
      {/* The ball throw, played big over the table (2026-10-31). */}
      <BallThrowStage
        ball={ball}
        throwKey={ball ? `${card.id}-${session.discarded}` : null}
        name={card.title}
      />
      {ballSheet && (
        <ExtrasSheet
          title="Throw which ball?"
          extras={ballRows}
          onTake={(row) => {
            setPicking(null);
            row.run();
          }}
          onClose={() => setPicking(null)}
        />
      )}
      {choiceOpen && (
        <ChoiceSheet
          title={card.title}
          rows={choices}
          theme={crawl}
          onTake={(row) => {
            setChoosingAt(null);
            onOffer?.(row.index, row.branch);
          }}
          onClose={() => setChoosingAt(null)}
        />
      )}
      {fanSheet && (
        <ExtrasSheet
          title="Evolve into"
          extras={branchRows}
          onTake={(row) => {
            setFanning(null);
            row.run();
          }}
          onClose={() => setFanning(null)}
        />
      )}
      {usingSheet && (
        <ExtrasSheet
          extras={extraList}
          onTake={(extra) => {
            setUsing(null);
            extra.run();
          }}
          onClose={() => setUsing(null)}
        />
      )}
      {ask && card.spoils && (
        <SpoilsSheet
          session={session}
          spoils={card.spoils}
          theme={crawl}
          onTake={(i) => {
            haptic("success");
            setAsking(null);
            onSettle(true, i);
          }}
          onKeep={() => {
            haptic("tap");
            setAsking(null);
            onSettle(true);
          }}
          onClose={() => {
            // Not won after all: the stamp lifts with the question.
            setAsking(null);
            setStamping(null);
          }}
        />
      )}
      {spoils && sheet && (
        <SpoilsSheet
          session={session}
          spoils={spoils}
          theme={crawl}
          onTake={onSpoils}
          onKeep={onKeepGear}
          onClose={() => setSheetClosed(session.discarded)}
        />
      )}
    </>
  );
}
