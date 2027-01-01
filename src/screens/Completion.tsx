import { dragonStyle } from "../presentation/dragon-colors";
import { Button, Artwork } from "../components/UI";
import { asset } from "../presentation/theme";
import { QuestRecord } from "../components/QuestRecord";
import { CrawlIcon, CrawlRecord, NemesisPanel } from "../components/Crawl";
import type { QuestState } from "../game/types";
import { crawlTheme } from "../components/crawlTheme";
import type { ChronicleNews, questRecord } from "../game/engine";
import { reducedMotion } from "../presentation/motion";
import { buildRunPoster } from "../presentation/run-poster-data";
import { haptic } from "../app/haptics";
import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type ComponentType,
  type ComponentProps,
  type CSSProperties,
} from "react";
import type { EndingKind } from "../components/moments/Ending";

// The ending's show (2026-11-01): a lazy chunk, played once over the end
// screen when the table has just reached it.
type EndingProps = ComponentProps<
  typeof import("../components/moments/Ending").default
>;
const Ending = lazy((): Promise<{ default: ComponentType<EndingProps> }> =>
  import("../components/moments/Ending").catch(() => ({
    default: NoEnding,
  })),
);
function NoEnding() {
  return null;
}
/** The end of a game: a toast to the table, or, when a quest mode's finale is
 * beaten, the Hall of Fame with the run laid out. A crawl ends either way:
 * the last boss falls, or the party wipes. */
export function Completion({
  count,
  record,
  ballad = [],
  singleBlow = false,
  dragon,
  news = null,
  mode,
  league = false,
  packId,
  packTitles = [],
  celebrate,
  starting = false,
  onReplay,
  onSetup,
  onFinish,
  onUndo,
  quest,
}: {
  /** The Quest's run, for its rival's Nemesis panel (Rivals Phase 5). */
  quest?: QuestState;
  count: number;
  record: ReturnType<typeof questRecord>;
  /** The Quest's verse (The Quest 2.0 Phase 3): empty for any other game. */
  ballad?: string[];
  /** The dragon fell to a natural 20: "With a single blow" over the title. */
  singleBlow?: boolean;
  /** The Quest 2.1: the run ended at the dragon (slain, or the party
   * fell to it): its card, named in the title, its eye closing. */
  dragon?: { id: string; title: string };
  /** What this run just added to the Chronicle (The Quest 2.0 Phase 7),
   * shown only as the table arrives; dragons slain first by title. */
  news?: (Omit<ChronicleNews, "firsts"> & { firsts: string[] }) | null;
  /** The quest mode's name, e.g. "Pokémon League". */
  mode?: string;
  league?: boolean;
  /** The quest's pack: a crawl's words and marks. */
  packId?: string;
  /** Display titles of the packs played (for the shareable Run Poster). */
  packTitles?: string[];
  celebrate: boolean;
  /** The next run's cards are on their way; Play again waits for them. */
  starting?: boolean;
  onReplay: () => void;
  onSetup: () => void;
  onFinish: () => void;
  /** Take back the move that ended the game (a mis-tapped Lost that wiped
   * the party); absent when there is nothing to take back. */
  onUndo?: () => void;
}) {
  const crawl = record?.party;
  const wiped = !!crawl?.wiped;
  const look = crawlTheme(packId);
  const plain = wiped ? look.wiped : look.won;
  // The Quest 2.1: the dragon slain is named ("Stormcrown is slain.").
  const end =
    dragon && !wiped && packId === "dungeon"
      ? { ...plain, title: [dragon.title, plain.title[1]] as [string, string] }
      : plain;
  // Seen once: `celebrate` is the table arriving here, never a reload.
  const [show, setShow] = useState(celebrate);
  if (celebrate && !show) setShow(true);
  useEffect(() => {
    if (!celebrate) return;
    haptic(wiped ? "error" : "fanfare");
  }, [celebrate, wiped]);
  const [shown, setShown] = useState(false);
  // The unlock moment (M24): after the ending's show, a wax seal stamps in
  // with each new unlock, 2.5 s each; a tap skips. Reduced Motion and a
  // reload show the news line alone.
  const unlocked = news?.unlocked ?? [];
  const [sealAt, setSealAt] = useState(0);
  const sealing = show && shown && sealAt < unlocked.length && !reducedMotion();
  useEffect(() => {
    if (!sealing) return;
    haptic("success");
    const t = window.setTimeout(() => setSealAt((n) => n + 1), 2500);
    return () => window.clearTimeout(t);
  }, [sealing, sealAt]);
  const newsLine = news
    ? [
        ...news.firsts.map((title) => `${title} slain`),
        ...news.feats.map((f) => f.name),
        ...unlocked.map((u) => u.name),
      ]
    : [];
  const [sharing, setSharing] = useState(false);
  const sharePoster = async () => {
    if (sharing) return;
    haptic("tap");
    setSharing(true);
    try {
      const posterTitle: [string, string] = crawl
        ? end.title
        : record?.won
          ? ["Hall of", "Fame."]
          : ["To good", "company."];
      const data = buildRunPoster({
        count,
        record,
        quest,
        ballad,
        singleBlow,
        dragon,
        mode,
        league,
        packId,
        packTitles,
        title: posterTitle,
        verdict: crawl ? end.verdict : undefined,
      });
      const mod = await import("../presentation/run-poster");
      await mod.shareRunPoster(data);
    } finally {
      setSharing(false);
    }
  };
  const kind: EndingKind = crawl
    ? league
      ? wiped
        ? "whiteout"
        : "hall"
      : wiped
        ? "wiped"
        : "survived"
    : "toast";
  return (
    <>
      {show && !shown && (
        <Suspense fallback={null}>
          <Ending
            kind={kind}
            record={record}
            packId={packId}
            count={count}
            title={end.title}
            ballad={ballad}
            singleBlow={singleBlow}
            dragon={packId === "dungeon" ? dragon?.id : undefined}
            onDone={() => setShown(true)}
          />
        </Suspense>
      )}
      {sealing && (
        <button
          className="chronicle-seal"
          key={sealAt}
          aria-label={`Unlocked: ${unlocked[sealAt].name}. ${unlocked[sealAt].adds}`}
          onClick={() => setSealAt((n) => n + 1)}
        >
          <span className="wax" aria-hidden="true" />
          <strong>{unlocked[sealAt].name}</strong>
          <small>{unlocked[sealAt].adds}</small>
        </button>
      )}
      <section
        className={`complete${record?.won ? ` hall-of-fame${league ? " painted-hall" : packId === "dungeon" ? " painted-hall quest-hall" : ""}` : ""}${crawl ? " crawl-end" : ""}${wiped ? " wiped" : ""}${celebrate ? " celebrate" : ""}`}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) onFinish();
        }}
      >
        <div className="complete-main">
          {crawl && record ? (
            <>
              <CrawlIcon
                name={wiped ? "wiped" : "boss"}
                theme={look}
                className="crawl-end-mark"
              />
              <p className="hall-kicker">
                {singleBlow ? "With a single blow" : mode}
              </p>
              <h1>
                {end.title[0]}
                <br />
                <em>{end.title[1]}</em>
              </h1>
              <p className="crawl-verdict">{end.verdict}</p>
              {ballad.length > 0 && (
                // The run as a verse (M20, M21): written in line by line as
                // the table arrives, read as it stands on a reload.
                <p
                  className={`crawl-ballad${packId === "dungeon" ? " illuminated" : ""}`}
                  style={
                    dragon ? (dragonStyle(dragon.id) as CSSProperties) : undefined
                  }
                >
                  {ballad.map((line, i) => (
                    <span key={i} style={{ "--i": i } as CSSProperties}>
                      {line}
                    </span>
                  ))}
                </p>
              )}
              {newsLine.length > 0 && (
                <p className="chronicle-news">
                  New in the Chronicle: {newsLine.join(" · ")}
                </p>
              )}
              <CrawlRecord record={record} theme={look} />
              {/* Rivals Phase 5: the run's rival, and how it ended. */}
              {quest && <NemesisPanel quest={quest} won={!!record?.won} />}
            </>
          ) : record?.won ? (
            <>
              <p className="hall-kicker">{mode}</p>
              <h1>
                Hall of
                <br />
                <em>Fame.</em>
              </h1>
              <QuestRecord record={record} league={league} />
            </>
          ) : (
            <>
              <Artwork src={asset("art/side-quest-emblem.webp")} alt="" />
              <p className="hall-kicker">Side quest complete</p>
              <h1>
                To good
                <br />
                <em>company.</em>
              </h1>
            </>
          )}
          <p className="cards-played">
            {count} {count === 1 ? "card" : "cards"} played
          </p>
        </div>
        <div className="complete-actions">
          <Button disabled={starting} onClick={onReplay}>
            {starting ? "Dealing…" : "Play again"}
          </Button>
          <div className="complete-secondary">
            <Button
              variant="menu-row"
              className="complete-setup-btn"
              disabled={starting}
              onClick={onSetup}
            >
              Back to setup
            </Button>
            <button
              type="button"
              className="ballad-share poster-share"
              disabled={sharing}
              onClick={() => void sharePoster()}
            >
              {sharing ? "Making poster…" : "Share poster"}
            </button>
          </div>
          {onUndo && (
            <Button
              variant="text-button"
              className="undo-end"
              disabled={starting}
              onClick={onUndo}
            >
              Undo last move
            </Button>
          )}
        </div>
      </section>
    </>
  );
}
