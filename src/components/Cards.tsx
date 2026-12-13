import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ballWords } from "./BallThrow";
import type {
  CardDefinition,
  DiceRoll,
  PartyState,
  QuestState,
} from "../game/types";
import { CardStakes, everyoneStands } from "./Crawl";
import type { CrawlTheme } from "./crawlTheme";
import { diceResultText } from "../presentation/dice/result-text";
import { readTotal, rollWins } from "../game/dice";
import { CardPackMarks } from "./PackMarks";
import { badgeArt } from "../presentation/league-art";
import type { Matchup } from "../game/matchup";
import { TypeMark } from "./LeagueMarks";
import { pokemonTypes } from "../presentation/pokemon-types";
import {
  type Accent,
  accentStyle,
  cardFrontKind,
  ownAccent,
} from "./cardAccent";
/** Whether the rules fit or scroll. Measured on resize only: the fades at
 * the scroller's ends follow the scroll in CSS (a scroll-driven animation,
 * Safari 26), so scrolling re-renders nothing. */
type Overflow = "none" | "scroll";
/** The smallest a rule's text shrinks to fit the card: 26px becomes 20px. */
const RULES_FIT_MIN = 0.77;

/** Resolved amounts carry the emphasis. */
const boldNumbers = (text: string) =>
  text
    .split(/(\d+)/)
    .map((part, index) =>
      /^\d+$/.test(part) ? <strong key={index}>{part}</strong> : part,
    );

// How far a finger may drift and still count as a tap. A real thumb rolls
// well past 8px on a press, so a tighter limit made ordinary taps fail.
const TAP_SLOP = 16;

export function CardFace({
  card,
  packIds,
  roll = null,
  shown = null,
  party,
  quest,
  hits = 0,
  crawl,
  target,
  matchup = null,
  strike,
  ball = null,
  finish = null,
  accent = null,
}: {
  card: CardDefinition;
  packIds?: readonly string[];
  roll?: DiceRoll | null;
  /** What replaces the rules: the held secret, or a finished timer's end. */
  shown?: "secret" | "end" | null;
  /** A crawl's party: the card shows what it puts on the line. */
  party?: PartyState;
  /** The crawl's run, for a heal seal's net value. */
  quest?: QuestState;
  /** Swings a crawl boss or ambush needs (`hitsNeeded`); 0 for others. */
  hits?: number;
  /** The crawl's words and marks, with `party`. */
  crawl?: CrawlTheme;
  /** The roll a crawl battle has to beat (`rollTarget`), for its gem. */
  target?: { target: number; count: number; sides: number } | null;
  /** A League fight's type matchup against the starter (`cardMatchup`). */
  matchup?: Matchup | null;
  /** A strike's outcome (the engine's `strikeOutcome`); read from `matchup`
   * without it. */
  strike?: "won" | "lost" | null;
  /** The ball thrown at this Pokémon (the engine's `thrownBall`): replaces
   * the rules with the throw and the line it read. */
  ball?: {
    face: number;
    need: number;
    caught: boolean;
    line: string;
    /** Thrown with the Master Ball (2026-11-01): a purple ball. */
    master?: boolean;
    /** The ball, when not a Poké Ball (2026-11-01). */
    ball?: "great" | "ultra" | "master";
  } | null;
  /** A foil over the frame (2026-11-01): gold or silver for a boss. */
  finish?: "gold" | "silver" | "prism" | null;
  /** The title band's colour (`cardAccent`); the frame's teal without. */
  accent?: Accent | null;
}) {
  // A strike reads the line for its matchup (the engine's `strikeText`).
  const outcome =
    strike !== undefined
      ? strike
      : matchup?.edge === "advantage"
        ? "won"
        : matchup?.edge === "disadvantage"
          ? "lost"
          : null;
  const strikeEdge =
    outcome === "won"
      ? "advantage"
      : outcome === "lost"
        ? "disadvantage"
        : "even";
  const strikeLine = card.strike ? card.strike[strikeEdge] : null;
  const gesture = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startScrollTop: number;
    cancelClick: boolean;
  } | null>(null);
  const rulesRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState<Overflow>("none");
  const markGesture = (pointerId: number) => {
    if (gesture.current?.pointerId === pointerId)
      gesture.current.cancelClick = true;
  };
  const cancelGestureByScroll = () => {
    if (gesture.current) gesture.current.cancelClick = true;
  };
  const updateOverflow = () => {
    const el = rulesRef.current;
    if (!el) return;
    setOverflow(el.scrollHeight > el.clientHeight + 2 ? "scroll" : "none");
  };
  // Keep the original rule until the dice have been dismissed.
  const resolved = !!roll?.returned;
  const thrown = !!ball;
  // A typed card wears its type in the ribbon (the trio as the brother it
  // sends out, once the starter is known); others keep their badge art.
  const type = matchup?.theirs ?? card.type;
  const badge = type ? null : badgeArt(card.id);
  // A lost battle's badge greys out once the result is on the card.
  const lost =
    resolved &&
    !!card.battle &&
    !!card.dice &&
    !rollWins(card.dice, roll!.values, roll!);
  useLayoutEffect(() => {
    const title = titleRef.current;
    const heading = title?.querySelector<HTMLElement>("h2");
    if (!title || !heading) return;
    let live = true;
    const fits = (size: number) => {
      heading.style.fontSize = `${size}px`;
      const lineHeight = parseFloat(getComputedStyle(heading).lineHeight);
      // Fractional height: a rounded offsetHeight lets the search settle on a
      // size that still spills a sub-pixel past the band. The rect is drawn
      // in screen space, though, and a fit can run mid-flip (a resize or a
      // font load), when the 3D turn stretches it and the title would stay
      // stuck small. Divide by the band's own on-screen stretch: both sit in
      // the same plane, so this recovers the flat height at any angle.
      // The computed height is the band's exact, untransformed layout height;
      // offsetHeight is rounded and skews the ratio by up to a pixel.
      const band = title.getBoundingClientRect().height;
      const flat = parseFloat(getComputedStyle(title).height);
      const stretch = band > 0 && flat > 0 ? band / flat : 1;
      const height = heading.getBoundingClientRect().height / stretch;
      return (
        height <= title.clientHeight + 1 &&
        heading.scrollWidth <= title.clientWidth + 1 &&
        height / lineHeight <= 2.1
      );
    };
    const measure = () => {
      if (!live) return;
      heading.style.removeProperty("font-size");
      const base = parseFloat(getComputedStyle(heading).fontSize);
      if (fits(base)) {
        heading.style.removeProperty("font-size");
        return;
      }
      const minimum = Math.min(base, 18);
      if (!fits(minimum)) return; // Keep the full title scrollable for old saves.
      let low = minimum;
      let high = base;
      for (let i = 0; i < 8; i++) {
        const middle = (low + high) / 2;
        if (fits(middle)) low = middle;
        else high = middle;
      }
      heading.style.fontSize = `${Math.floor(low * 10) / 10}px`;
    };
    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(title);
    document.fonts
      ?.load('700 30px "Source Serif 4 Title"')
      .then(measure)
      .catch(() => undefined);
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [card.title]);
  useEffect(() => {
    // A rule too long for a small card (Safari's toolbar, an SE) shrinks
    // its text, down to RULES_FIT_MIN of the size, before it has to scroll.
    // Larger Text (an enlarged root size) is the reader's choice: it scrolls.
    const fitRules = () => {
      const el = rulesRef.current;
      if (!el) return;
      const spills = () => el.scrollHeight > el.clientHeight + 1;
      el.style.removeProperty("--rules-fit");
      const root = parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      if (root > 16 || !spills()) return;
      let low = RULES_FIT_MIN;
      let high = 1;
      el.style.setProperty("--rules-fit", String(low));
      if (!spills())
        for (let i = 0; i < 6; i++) {
          const middle = (low + high) / 2;
          el.style.setProperty("--rules-fit", String(middle));
          if (spills()) high = middle;
          else low = middle;
        }
      el.style.setProperty("--rules-fit", String(low));
    };
    const refit = () => {
      fitRules();
      updateOverflow();
    };
    refit();
    const el = rulesRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(refit);
    observer.observe(el);
    // Web fonts change the wrapped line count without resizing the scroller
    // box, so observe the content and re-measure once fonts settle.
    for (const child of el.children) observer.observe(child);
    document.fonts?.ready.then(refit).catch(() => undefined);
    return () => observer.disconnect();
  }, [resolved, card.id, shown, thrown]);
  const frontKind = cardFrontKind(card);
  return (
    <div
      className={`study-face${card.ribbon ? ` has-ribbon tone-${card.ribbonTone ?? "gold"}` : ""}${lost ? " battle-lost" : ""}${finish ? ` foiled foil-${finish}` : ""}${accent ? " accented" : ""}`}
      style={accentStyle(accent)}
      data-accent={accent?.source}
      data-front={frontKind ?? undefined}
      // A drag anywhere on the face (rules or an enlarged title) must scroll or
      // scrub, never activate the card action. A stationary tap still passes.
      onPointerDown={(event) => {
        gesture.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          startScrollTop: rulesRef.current?.scrollTop ?? 0,
          cancelClick: false,
        };
      }}
      onPointerMove={(event) => {
        // A foil follows the finger (read only: the drag rule below holds).
        if (finish) {
          const r = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty(
            "--fx",
            String((event.clientX - r.left) / r.width),
          );
          event.currentTarget.style.setProperty(
            "--fy",
            String((event.clientY - r.top) / r.height),
          );
        }
        const active = gesture.current;
        if (
          active?.pointerId === event.pointerId &&
          Math.hypot(
            event.clientX - active.startX,
            event.clientY - active.startY,
          ) > TAP_SLOP
        )
          active.cancelClick = true;
      }}
      onPointerCancel={(event) => markGesture(event.pointerId)}
      onClick={(event) => {
        const cancelClick = gesture.current?.cancelClick;
        gesture.current = null;
        if (cancelClick) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {(accent || finish) && (
        // The title band's enamel, recoloured (and on a boss, foiled)
        // through the band's mask: the frame, parchment and rules untouched.
        <span className="card-enamel" aria-hidden="true">
          <i className="enamel-ink" />
          <i className="enamel-tint" />
          {finish && <i className="enamel-sheen" />}
        </span>
      )}
      <div
        ref={titleRef}
        className="study-title"
        onScroll={cancelGestureByScroll}
      >
        <h2>{card.title}</h2>
      </div>
      <div className="study-body">
        {card.ribbon && (
          <p className="card-ribbon">
            {badge && <img className="ribbon-badge" src={badge} alt="" />}
            {type && (
              <TypeMark
                type={type}
                className="ribbon-type"
                label={`${pokemonTypes[type].name} type`}
              />
            )}
            <span>{card.ribbon}</span>
          </p>
        )}
        <div
          ref={rulesRef}
          className={`study-rules ${resolved || ball || shown === "end" ? "rules-resolved" : ""}`}
          data-overflow={overflow}
          onScroll={(event) => {
            const active = gesture.current;
            if (
              active &&
              event.currentTarget.scrollTop !== active.startScrollTop
            )
              active.cancelClick = true;
          }}
        >
          {ball ? (
            <div
              className={`ball-result ${ball.caught ? "caught" : "fled"}${ball.ball ? ` ball-${ball.ball}` : ""}`}
            >
              <div
                className="ball-throw"
                aria-label={
                  ball.master
                    ? "Threw the Master Ball. Caught."
                    : `${ballWords(ball)}: threw a ${ball.face}. ${ball.caught ? "Caught" : "It got away"}.`
                }
              >
                <span className="ball-face" aria-hidden="true">
                  {ball.face}
                </span>
                <span className="ball-need" aria-hidden="true">
                  {ballWords(ball)}
                </span>
              </div>
              <p className="ball-verdict">
                {ball.caught ? "Caught!" : "It got away."}
              </p>
              <p className="resolved-instruction">{boldNumbers(ball.line)}</p>
            </div>
          ) : resolved ? (
            <div className="dice-result">
              <div
                className="dice-result-equation"
                aria-label={
                  card.dice!.sides === 2
                    ? `Flipped ${roll!.values[0] === 2 ? "heads" : "tails"}`
                    : `${roll!.edge ? `Rolled with ${roll!.edge}: kept ` : "Rolled "}${roll!.values.join(" plus ")}${
                        roll!.values.length > 1 ? `, total ${roll!.total}` : ""
                      }${
                        roll!.bonus
                          ? `, ${roll!.bonus < 0 ? "minus" : "plus"} ${Math.abs(roll!.bonus)}, reads ${readTotal(card.dice!, roll!.values, roll!)}`
                          : ""
                      }${roll!.dropped ? `; dropped ${roll!.dropped.join(" plus ")}` : ""}`
                }
              >
                <span className="dice-result-faces" aria-hidden="true">
                  {roll!.values.map((value, index) =>
                    card.dice!.sides === 2 ? (
                      // A coin (The Quest 2.1): the face, struck in gold.
                      <span
                        className={`dice-result-face coin-result ${value === 2 ? "heads" : "tails"}`}
                        key={index}
                      >
                        {value === 2 ? "Heads" : "Tails"}
                      </span>
                    ) : (
                      <span className="dice-result-face" key={index}>
                        {value}
                      </span>
                    ),
                  )}
                </span>
                {/* A starter's bonus on a crawl d20: the face, the bonus, and
                    the total the card reads. */}
                {!!roll!.bonus && (
                  <span className="dice-result-total" aria-hidden="true">
                    <span className="dice-result-bonus">
                      {roll!.bonus < 0 ? "−" : "+"}
                      {Math.abs(roll!.bonus)}
                    </span>
                    <span>=</span>
                    <strong>
                      {readTotal(card.dice!, roll!.values, roll!)}
                    </strong>
                  </span>
                )}
                {roll!.values.length > 1 && (
                  <span className="dice-result-total" aria-hidden="true">
                    <span>=</span>
                    <strong>{roll!.total}</strong>
                  </span>
                )}
                {roll!.dropped && (
                  <span className="dice-result-dropped" aria-hidden="true">
                    {roll!.dropped.map((value, index) => (
                      <span className="dice-result-face" key={index}>
                        {value}
                      </span>
                    ))}
                  </span>
                )}
              </div>
              {roll!.flinched && (
                <p className="dice-result-flinch">A 20 was rerolled.</p>
              )}
              <p className="resolved-instruction">
                {boldNumbers(diceResultText(card, roll!))}
              </p>
            </div>
          ) : shown === "secret" && card.secret ? (
            // A word for the table to read across the room prints large.
            <div
              className={`card-secret${card.secret.length <= 24 ? " word" : ""}`}
            >
              <span className="card-secret-label">Secret</span>
              <p>{card.secret}</p>
            </div>
          ) : shown === "end" && card.timer ? (
            <p className="resolved-instruction timer-end">{card.timer.end}</p>
          ) : strikeLine ? (
            // A strike: the line its matchup picked, alone (its `rules` is the
            // even line). A strike saved before 2026-10-27 still has a
            // separate setup, which prints above the line.
            <div
              className={`card-strike${card.rules === card.strike!.even ? " single" : ""}`}
            >
              {card.rules !== card.strike!.even && <p>{card.rules}</p>}
              <p
                className={`resolved-instruction strike-line strike-${strikeEdge}`}
              >
                {boldNumbers(strikeLine)}
              </p>
            </div>
          ) : (
            <>
              {/* The swing that can fell the dragon (The Quest 2.0). */}
              {everyoneStands(card, party, hits ?? 0) && (
                <p className="card-stands">Everyone stands.</p>
              )}
              <p>{card.rules}</p>
            </>
          )}
        </div>
        <div className="card-footer">
          {party && crawl && (
            <CardStakes
              card={card}
              party={party}
              quest={quest}
              hits={hits}
              theme={crawl}
              strike={card.strike ? strikeEdge : undefined}
              target={target}
            />
          )}
          {/* A crawl plays one pack: its seals take the foot instead. */}
          {!party && <CardPackMarks cardId={card.id} packIds={packIds} />}
        </div>
      </div>
    </div>
  );
}
export function CardFrame({
  card,
  packIds,
  roll,
  matchup,
  strike,
}: {
  card: CardDefinition;
  packIds?: readonly string[];
  roll?: DiceRoll | null;
  /** A strike's matchup and outcome, so it reads the line it was put aside
   * with. */
  matchup?: Matchup | null;
  strike?: "won" | "lost" | null;
}) {
  return (
    <article className="previous-card">
      <CardFace
        card={card}
        packIds={packIds}
        roll={roll}
        matchup={matchup}
        strike={strike}
        accent={ownAccent(card)}
      />
    </article>
  );
}
