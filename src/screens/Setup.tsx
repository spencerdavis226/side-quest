import { lazy, Suspense, useState, type ComponentType } from "react";
import {
  chooseLength,
  chooseQuest,
  MODE_LIMITS,
  type DeckChoice,
  type Preferences,
} from "../app/persistence";
import type { PackDefinition } from "../game/types";
import { questRoute, unlocks, type Chronicle } from "../game/engine";
import { Button, DeckChoices, Modal, PackTile } from "../components/UI";
import { PackLogo, ModeMark } from "../components/PackMarks";
import { asset } from "../presentation/theme";
import { CrawlIcon } from "../components/Crawl";
import { crawlTheme } from "../components/crawlTheme";
import { Guide } from "../components/Guide";
import type { CustomPack } from "../app/custom-packs";
import {
  getNightTheme,
  NIGHT_THEMES,
  type NightThemeChoice,
} from "../presentation/night-themes";
import {
  getLeagueTheme,
  getQuestTheme,
  LEAGUE_THEMES,
  QUEST_THEMES,
  type LeagueThemeChoice,
  type QuestThemeChoice,
} from "../presentation/mode-themes";

// House Rules pack builder & QR share (Phase 5): lazy chunk, opened from the
// Card packs sheet so zero builder/QR code touches the initial load.
const HousePackModal = lazy(() => import("../components/HousePackModal"));

// The Chronicle (The Quest 2.0 Phase 7): a lazy chunk, opened from here.
type ChronicleProps = {
  chronicle: Chronicle;
  /** Show the Pokémon League's record instead of The Quest's. */
  league?: boolean;
  onUnlockAll: () => void;
};
const ChronicleBook = lazy(
  (): Promise<{ default: ComponentType<ChronicleProps> }> =>
    import("./Chronicle").catch(() => ({ default: NoChronicle })),
);
function NoChronicle() {
  return <p>The Chronicle couldn’t load. Check the connection.</p>;
}
/** The Quest's pack: its Chronicle, Heroic mode and gold mark. */
const QUEST_PACK = "dungeon";
/** The Pokémon League's pack: its own page in the Chronicle. */
const LEAGUE_PACK = "pokemon";
/** Packs hidden from Setup's Pack Picker (kept in catalog so old saves still load). */
const HIDDEN_PACKS = new Set(["dealer"]);

export function Setup({
  prefs,
  packs,
  starting = false,
  onChange,
  onStart,
  chronicle,
  onUnlockAll = () => {},
  customPacks = [],
  onSaveCustomPacks,
}: {
  prefs: Preferences;
  packs: PackDefinition[];
  /** The deck's cards are on their way; Play waits for them. */
  starting?: boolean;
  onChange: (prefs: Preferences) => void;
  onStart: () => void;
  /** The Quest's record across runs (absent: none yet). */
  chronicle?: Chronicle;
  onUnlockAll?: () => void;
  /** User-authored House Rules decks (Phase 5). */
  customPacks?: CustomPack[];
  onSaveCustomPacks?: (next: CustomPack[], selectId?: string) => void;
}) {
  const [packsOpen, setPacksOpen] = useState(false);
  const [houseOpen, setHouseOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const themeChoice: NightThemeChoice = prefs.theme ?? "auto";
  const activeThemeSpec =
    themeChoice === "auto" ? null : getNightTheme(themeChoice);
  const questThemeChoice: QuestThemeChoice = prefs.questTheme ?? "auto";
  const activeQuestThemeSpec =
    questThemeChoice === "auto" ? null : getQuestTheme(questThemeChoice);
  const leagueThemeChoice: LeagueThemeChoice = prefs.leagueTheme ?? "auto";
  const activeLeagueThemeSpec =
    leagueThemeChoice === "auto" ? null : getLeagueTheme(leagueThemeChoice);
  const earned = chronicle ? unlocks(chronicle) : new Set<string>();
  const [guideOpen, setGuideOpen] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);
  const visiblePacks = packs.filter((pack) => !HIDDEN_PACKS.has(pack.id));
  const selected = visiblePacks.filter((pack) =>
    prefs.config.packIds.includes(pack.id),
  );
  const cardCount = new Set(
    selected.flatMap((pack) => [
      ...pack.cardIds,
      ...(pack.id === prefs.config.quest && prefs.choice === "quest"
        ? (pack.quest?.cardIds ?? [])
        : []),
    ]),
  ).size;
  const limit = MODE_LIMITS[prefs.choice];
  const questPack = prefs.choice === "quest" ? prefs.config.quest : undefined;
  // A crawl plays its own deck, so the pack picker steps aside.
  const crawlPack = packs.find((p) => p.id === questPack && p.quest?.party);
  const crawl = !!crawlPack;
  const crawlLook = crawlTheme(crawlPack?.id);
  const theQuest = crawlPack?.id === QUEST_PACK;
  // Heroic: two fewer hearts (The Quest 2.0 Phase 7).
  const heroic = theQuest && earned.has("heroic") && !!prefs.config.heroic;
  const setHeroic = (on: boolean) => {
    const { heroic: _was, ...config } = prefs.config;
    onChange({ ...prefs, config: on ? { ...config, heroic: true } : config });
  };
  // A floor is a slot holding a stage of rooms (a run of several picks);
  // tonight's omen and Last Call are single cards. The League counts gyms.
  const crawlFloors = !crawlPack
    ? 0
    : crawlLook.lengthOf
      ? crawlLook.lengthOf(questRoute(crawlPack.quest!, () => 0))
      : crawlPack.quest!.finale.filter((slot) =>
          ("oneOf" in slot
            ? slot.oneOf.flat()
            : "choose" in slot
              ? slot.choose.routes.flat()
              : [slot]
          ).some((st) => st.pick > 1),
        ).length;
  // The Chronicle: The Quest's record, or the League's (2026-11-14).
  const league = crawlPack?.id === LEAGUE_PACK;
  const record = theQuest ? chronicle : league ? chronicle?.league : undefined;
  const showChronicle = !!record && record.played > 0;
  const showHeroic = theQuest && earned.has("heroic");
  const hearts = crawlPack
    ? crawlPack.quest!.party!.hearts - (heroic ? 2 : 0)
    : 0;
  // Leaving a quest mode switches its pack off again if choosing it switched
  // the pack on (persistence.ts).
  const pickLength = (choice: DeckChoice) =>
    onChange(choice === "quest" ? prefs : chooseLength(prefs, choice));
  // A quest mode plays its own pack, plus whatever else is selected.
  const pickQuest = (id: string) => onChange(chooseQuest(prefs, id, packs));
  const toggle = (id: string) => {
    if (id === questPack) return;
    const next = new Set(prefs.config.packIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange({
      ...prefs,
      config: {
        ...prefs.config,
        packIds: packs.filter((pack) => next.has(pack.id)).map((p) => p.id),
      },
    });
  };
  return (
    <section className="setup">
      <div className="intro">
        <h1>
          {crestFailed ? (
            <span className="crest-fallback">
              Side <em>Quest</em>
            </span>
          ) : (
            <img
              className="side-quest-title-crest"
              src={asset("art/side-quest-title-crest.webp")}
              width="768"
              height="276"
              alt="Side Quest"
              onError={() => setCrestFailed(true)}
            />
          )}
        </h1>
      </div>
      <div className="setup-section">
        {/* The one way into How to play before a game; in a game it is in
            the pause menu. It explains the mode chosen. */}
        <div className="section-label">
          <h2>How long?</h2>
          <button className="guide-link" onClick={() => setGuideOpen(true)}>
            How to play ›
          </button>
        </div>
        <DeckChoices value={prefs.choice} onChange={pickLength} />
        <div className="lengths quest-modes" role="group" aria-label="Modes">
          {packs
            .filter((pack) => pack.quest)
            .map((pack) => (
              <Button
                variant="choice"
                className={`quest-mode${
                  // The gold mark: the Dragon King slain.
                  pack.id === QUEST_PACK && earned.has("gold-mark")
                    ? " gold-mark"
                    : ""
                }`}
                key={pack.id}
                aria-label={`${pack.quest!.mode}, ${pack.quest!.summary}`}
                aria-pressed={pack.id === questPack}
                onClick={() => pickQuest(pack.id)}
              >
                {pack.quest!.mark ? (
                  <ModeMark src={pack.quest!.mark} />
                ) : (
                  <PackLogo pack={pack} decorative />
                )}
                <span>
                  <strong>{pack.quest!.mode}</strong>
                  <small>{pack.quest!.summary}</small>
                </span>
              </Button>
            ))}
        </div>
      </div>
      {!crawl && (
        <div className="setup-section setup-packs">
          <div className="section-label">
            <h2>Card packs</h2>
            <button
              type="button"
              className="theme-link"
              onClick={() => setThemeOpen(true)}
            >
              <span
                className="theme-dot"
                aria-hidden="true"
                style={{
                  background: activeThemeSpec
                    ? `linear-gradient(135deg, ${activeThemeSpec.swatch[0]}, ${activeThemeSpec.swatch[1]})`
                    : "conic-gradient(#1b4744, #6e1622, #3d184d, #17402c, #13224a, #1b4744)",
                }}
              />
              <span>
                {activeThemeSpec ? activeThemeSpec.label : "Auto deck"} ›
              </span>
            </button>
          </div>
          <Button
            variant="menu-row"
            className="pack-selector"
            aria-label={`Choose packs. ${
              selected.length
                ? `${selected.map((pack) => pack.title).join(", ")}, ${cardCount} cards`
                : "Pick at least one"
            }`}
            onClick={() => setPacksOpen(true)}
          >
            <span>
              <strong>Choose packs</strong>
              {/* Marks, not names: four pack titles never fit one phone row. */}
              <small className={selected.length > 5 ? "many" : undefined}>
                {selected.map((pack) => (
                  <PackLogo key={pack.id} pack={pack} decorative />
                ))}
                <span>
                  {selected.length ? `${cardCount} cards` : "Pick at least one"}
                </span>
              </small>
            </span>
            <span aria-hidden="true">›</span>
          </Button>
        </div>
      )}
      {crawlPack && (
        <div className="setup-section setup-packs">
          <div className="section-label">
            <h2>{crawlLook.words.setupTitle}</h2>
            {(theQuest || league) && (
              <button
                type="button"
                className="theme-link"
                onClick={() => setThemeOpen(true)}
              >
                <span
                  className="theme-dot"
                  aria-hidden="true"
                  style={{
                    background: theQuest
                      ? activeQuestThemeSpec
                        ? `linear-gradient(135deg, ${activeQuestThemeSpec.swatch[0]}, ${activeQuestThemeSpec.swatch[1]})`
                        : "conic-gradient(#4a2c16, #2e1856, #6e1520, #4a2c16)"
                      : activeLeagueThemeSpec
                        ? `linear-gradient(135deg, ${activeLeagueThemeSpec.swatch[0]}, ${activeLeagueThemeSpec.swatch[1]})`
                        : "conic-gradient(#18383c, #143678, #22222c, #18383c)",
                  }}
                />
                <span>
                  {theQuest
                    ? activeQuestThemeSpec
                      ? activeQuestThemeSpec.label
                      : "Auto deck"
                    : activeLeagueThemeSpec
                      ? activeLeagueThemeSpec.label
                      : "Auto deck"}{" "}
                  ›
                </span>
              </button>
            )}
          </div>
          <div
            className="crawl-brief"
            role="img"
            aria-label={`${crawlPack.title}: ${crawlLook.words.setupBrief(hearts, crawlFloors)}`}
          >
            <PackLogo pack={crawlPack} decorative />
            <span>
              <strong>{crawlPack.title}</strong>
              <small>
                <CrawlIcon name="heart" theme={crawlLook} />
                {`${hearts} ${crawlLook.words.setupHearts} · ${crawlFloors} ${crawlLook.words.setupFloors}`}
              </small>
            </span>
          </div>
          {(showHeroic || showChronicle) && (
            <div className="quest-extras">
              {showHeroic && (
                <Button
                  variant="choice"
                  className="heroic-toggle"
                  aria-pressed={heroic}
                  onClick={() => setHeroic(!heroic)}
                >
                  <span>
                    <strong>Heroic</strong>
                    <small>{heroic ? "On · harder road" : "Harder road"}</small>
                  </span>
                  <span className="heroic-pip" aria-hidden="true" />
                </Button>
              )}
              {showChronicle && (
                <Button
                  variant="menu-row"
                  className="chronicle-open"
                  onClick={() => setChronicleOpen(true)}
                >
                  <span>
                    <strong>Chronicle</strong>
                    <small>
                      {`${record!.played} ${record!.played === 1 ? "run" : "runs"} · ${record!.won} won`}
                    </small>
                  </span>
                  <span aria-hidden="true">›</span>
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      {chronicleOpen && chronicle && (
        <Modal title="Chronicle" onClose={() => setChronicleOpen(false)}>
          <Suspense fallback={<p className="chronicle-loading">Opening…</p>}>
            <ChronicleBook
              chronicle={chronicle}
              league={league}
              onUnlockAll={onUnlockAll}
            />
          </Suspense>
          <Button onClick={() => setChronicleOpen(false)}>Done</Button>
        </Modal>
      )}
      {guideOpen && (
        <Modal title="How to play" onClose={() => setGuideOpen(false)}>
          <Guide
            crawl={
              crawlPack && {
                packId: crawlPack.id,
                hearts: crawlPack.quest!.party!.hearts,
              }
            }
          />
        </Modal>
      )}
      {limit !== null && cardCount > 0 && cardCount < limit && (
        <p className="pack-hint" role="status">
          These packs have {cardCount} cards, so some will repeat.
        </p>
      )}
      <Button onClick={onStart} disabled={!selected.length || starting}>
        {starting ? "Dealing…" : "Play"}
      </Button>
      {packsOpen && (
        <Modal title="Card packs" onClose={() => setPacksOpen(false)}>
          <div className="addon-list">
            {visiblePacks.map((pack) => (
              <PackTile
                key={pack.id}
                pack={pack}
                selected={selected.includes(pack)}
                locked={pack.id === questPack}
                onToggle={() => toggle(pack.id)}
              />
            ))}
          </div>
          {onSaveCustomPacks && (
            <Button
              variant="text-button"
              onClick={() => {
                setPacksOpen(false);
                setHouseOpen(true);
              }}
            >
              House Rules decks ›
            </Button>
          )}
          <Button onClick={() => setPacksOpen(false)}>Done</Button>
        </Modal>
      )}
      {themeOpen && !crawl && (
        <Modal title="Table and deck" onClose={() => setThemeOpen(false)}>
          <div className="theme-gallery" role="group" aria-label="Table and deck">
            <button
              type="button"
              className="theme-card"
              aria-pressed={themeChoice === "auto"}
              onClick={() => onChange({ ...prefs, theme: "auto" })}
            >
              <span className="theme-thumb-auto" aria-hidden="true">
                <span style={{ background: "#1b4744" }} />
                <span style={{ background: "#6e1622" }} />
                <span style={{ background: "#2d543c" }} />
                <span style={{ background: "#1a3254" }} />
              </span>
              <strong>Auto</strong>
              <small>Fresh each game</small>
            </button>
            {NIGHT_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="theme-card"
                aria-pressed={themeChoice === t.id}
                onClick={() => onChange({ ...prefs, theme: t.id })}
              >
                <img
                  className="theme-thumb"
                  src={asset(t.cardBack)}
                  alt=""
                  width={66}
                  height={99}
                />
                <strong>{t.label}</strong>
              </button>
            ))}
          </div>
          <Button onClick={() => setThemeOpen(false)}>Done</Button>
        </Modal>
      )}
      {themeOpen && theQuest && (
        <Modal title="Quest theme" onClose={() => setThemeOpen(false)}>
          <div className="theme-gallery" role="group" aria-label="Quest theme">
            <button
              type="button"
              className="theme-card"
              aria-pressed={questThemeChoice === "auto"}
              onClick={() => onChange({ ...prefs, questTheme: "auto" })}
            >
              <span className="theme-thumb-auto" aria-hidden="true">
                <span style={{ background: "#4a2c16" }} />
                <span style={{ background: "#2e1856" }} />
                <span style={{ background: "#6e1520" }} />
                <span style={{ background: "#d4a84e" }} />
              </span>
              <strong>Auto</strong>
              <small>Fresh each run</small>
            </button>
            {QUEST_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="theme-card"
                aria-pressed={questThemeChoice === t.id}
                onClick={() => onChange({ ...prefs, questTheme: t.id })}
              >
                <img
                  className="theme-thumb"
                  src={asset(t.cardBack)}
                  alt=""
                  width={66}
                  height={99}
                />
                <strong>{t.label}</strong>
              </button>
            ))}
          </div>
          <Button onClick={() => setThemeOpen(false)}>Done</Button>
        </Modal>
      )}
      {themeOpen && league && (
        <Modal title="League theme" onClose={() => setThemeOpen(false)}>
          <div className="theme-gallery" role="group" aria-label="League theme">
            <button
              type="button"
              className="theme-card"
              aria-pressed={leagueThemeChoice === "auto"}
              onClick={() => onChange({ ...prefs, leagueTheme: "auto" })}
            >
              <span className="theme-thumb-auto" aria-hidden="true">
                <span style={{ background: "#18383c" }} />
                <span style={{ background: "#143678" }} />
                <span style={{ background: "#22222c" }} />
                <span style={{ background: "#f4ca54" }} />
              </span>
              <strong>Auto</strong>
              <small>Fresh each run</small>
            </button>
            {LEAGUE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="theme-card"
                aria-pressed={leagueThemeChoice === t.id}
                onClick={() => onChange({ ...prefs, leagueTheme: t.id })}
              >
                <img
                  className="theme-thumb"
                  src={asset(t.cardBack)}
                  alt=""
                  width={66}
                  height={99}
                />
                <strong>{t.label}</strong>
              </button>
            ))}
          </div>
          <Button onClick={() => setThemeOpen(false)}>Done</Button>
        </Modal>
      )}
      {houseOpen && onSaveCustomPacks && (
        <Suspense fallback={null}>
          <HousePackModal
            packs={customPacks}
            onSave={(next) => onSaveCustomPacks(next)}
            onSelectPack={(packId) => {
              if (!prefs.config.packIds.includes(packId)) {
                onChange({
                  ...prefs,
                  config: {
                    ...prefs.config,
                    packIds: [...prefs.config.packIds, packId],
                  },
                });
              }
            }}
            onClose={() => setHouseOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
}
