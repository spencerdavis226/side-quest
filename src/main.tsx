import React, {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createRoot } from "react-dom/client";
import { packSummaries as packs } from "./content/pack-summaries.generated";
import { loadedPackBundle, loadPackBundle } from "./content/loaders";
import {
  ballad,
  chronicleNews,
  createSession,
  findCard,
  questRecord,
  recordRun,
  replaySession,
  singleBlow,
  unlocks,
  rivalMemory,
  type Chronicle,
  type ChronicleNews,
} from "./game/engine";
import type { SessionState } from "./game/types";
import {
  loadChronicle,
  saveChronicle,
  loadPreferences,
  loadSession,
  migrateStorageKeys,
  MODE_LIMITS,
  requestPersistence,
  save,
  SAVE_KEY,
  SETTINGS_KEY,
} from "./app/persistence";
import { PresentationController, type Effect } from "./presentation/controller";
import { usePresentation } from "./presentation/usePresentation";
import { screenChange } from "./presentation/screenChange";
import { playSfx, setMuted, unlockAudio, warmAudio } from "./presentation/audio";
import { requestGyroPermissionOnStart, setGyroEnabled } from "./presentation/gyro";
import { haptic, initHaptics, setHapticsEnabled } from "./app/haptics";
import { theme } from "./presentation/theme";
import { preloadUrl } from "./presentation/artwork";
import { resolveNightTheme } from "./presentation/night-themes";
import {
  resolveLeagueTheme,
  resolveQuestTheme,
} from "./presentation/mode-themes";
import {
  coreFrameSurfaces,
  LEAGUE_QUEST,
  leagueSurfaces,
  nightThemeFrontSurface,
  orientedArt,
  questHeroicSurfaces,
  questSurfaces,
  REALMS_QUEST,
} from "./presentation/frame-surfaces";
import { Button, IconButton, Notice } from "./components/UI";
import { TopBar } from "./components/TopBar";
import { useAppUpdate } from "./app/useAppUpdate";
import { useStandalone } from "./app/useStandalone";
import {
  INSTALL_HELP_KEY,
  isIOSSafari,
  loadInstallHelpDismissed,
} from "./app/install-help";
import { Atmosphere } from "./components/Atmosphere";
import { computeTension } from "./presentation/lighting";
import { crawlScene, lairScene } from "./components/crawlTheme";
import { dragonStyle } from "./presentation/dragon-colors";
import { Setup } from "./screens/Setup";
import { Play } from "./screens/Play";
import { Completion } from "./screens/Completion";
import { GameDialogs, warmTray, type DialogName } from "./screens/GameDialogs";
import { useWakeLock } from "./app/wakeLock";
import { PartyNewsBanner, StageBanner } from "./components/StageBanner";
import { PartyPulse } from "./components/crawl/PartyPulse";
import { MomentDirector } from "./components/moments/Director";
import { Announcer } from "./components/Announcer";
import { interlude, prologue, runKey } from "./components/prologue";
import { AppErrorBoundary } from "./components/ErrorBoundary";
import {
  customCardsFor,
  isCustomPackId,
  loadCustomPacks,
  saveCustomPacks,
  toPackDefinition,
  toPackSummary,
  type CustomPack,
} from "./app/custom-packs";
import "./style.css";
import "./presentation/theme-palettes.css";
import "./presentation/theme.css";
import "./presentation/card-front.css";
import "./presentation/crawl.css";
import "./presentation/hud-league.css";
import "./presentation/hud-quest.css";
import "./presentation/moments-eager.css";
import "./presentation/landscape.css";

// The opening of a crawl, shown apart from the table (2026-11-15). Lazy: it
// brings the Quest's art.
const Prologue = lazy(() => import("./screens/Prologue"));
// Shared House Rules pack import preview (Phase 5): lazy so QR/builder code
// stays out of the initial load.
const ImportPackModal = lazy(() =>
  import("./components/HousePackModal").then((m) => ({
    default: m.ImportPackModal,
  })),
);

// The app started: every module above loaded and ran. `index.html` shows
// "Side Quest needs iOS 26 or newer" on load when this never runs.
(window as Window & { __sideQuestStarted?: boolean }).__sideQuestStarted = true;
migrateStorageKeys();
// theme.motion's camelCase keys become kebab-case CSS variables
// (dialogExit -> --motion-dialog-exit), set once on the app root.
const motionStyles = Object.fromEntries(
  Object.entries(theme.motion).map(([key, value]) => [
    `--motion-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`,
    `${value}ms`,
  ]),
) as CSSProperties;
function App() {
  const [loaded] = useState(loadSession),
    [corrupt, setCorrupt] = useState(loaded.corrupt),
    [notice, setNotice] = useState(loaded.unavailable),
    [customPacks, setCustomPacks] = useState<CustomPack[]>(loadCustomPacks),
    [pendingImport, setPendingImport] = useState<CustomPack | null>(null),
    [prefs, setPrefs] = useState(() =>
      loadPreferences(customPacks.map((p) => p.id)),
    ),
    [modal, setModal] = useState<DialogName>(null),
    [installHelpDismissed, setInstallHelpDismissed] = useState(
      loadInstallHelpDismissed,
    ),
    [hidden, setHidden] = useState(document.hidden),
    [starting, setStarting] = useState(false),
    [loadFailed, setLoadFailed] = useState(false),
    // The Chronicle (The Quest 2.0 Phase 7): The Quest's record across
    // runs, under its own key; a session never depends on it. The ref is
    // what the save callback reads, the state what the screens show.
    [chronicle, setChronicle] = useState(loadChronicle),
    [news, setNews] = useState<ChronicleNews | null>(null);
  const chronicleRef = useRef<Chronicle>(chronicle);
  const keepChronicle = (next: Chronicle) => {
    chronicleRef.current = next;
    setChronicle(next);
    saveChronicle(next);
  };
  // Every save of The Quest or the Pokémon League folds into the
  // Chronicle: what it has seen at any time, and once the run ends, its
  // counts (once per run).
  const record = (next: SessionState | null) => {
    const quest = next?.config.quest;
    if (!next || (quest !== "dungeon" && quest !== "pokemon")) return;
    const before = chronicleRef.current;
    const after = recordRun(before, next, new Date().toISOString());
    if (after === before) return;
    keepChronicle(after);
    if (after.played > before.played) setNews(chronicleNews(before, after));
  };
  const onEffect = (effect: Effect) => {
    switch (effect) {
      case "deal":
        playSfx({ kind: "deal" });
        break;
      case "reveal":
        playSfx({ kind: "flip" });
        break;
      case "discard":
        playSfx({ kind: "discard" });
        break;
      case "press":
        playSfx({ kind: "ui", tone: "tap" });
        break;
      case "complete":
        playSfx({ kind: "moment", beat: "complete" });
        break;
    }
  };
  const {
    controller,
    session,
    outgoing,
    motion,
    transition,
    finishingRoll,
    undoable,
    undone,
  } = usePresentation(
    () =>
      new PresentationController(
        loaded.session,
        (next) => {
          if (!save(SAVE_KEY, next)) setNotice(true);
          record(next);
        },
        onEffect,
      ),
  );
  // Sync mute state, tactile haptics, gyroscope tilt, and unlock procedural audio.
  useEffect(() => {
    setMuted(!!prefs.muted);
  }, [prefs.muted]);
  useEffect(() => {
    setHapticsEnabled(!prefs.hapticsOff);
  }, [prefs.hapticsOff]);
  useEffect(() => {
    setGyroEnabled(!prefs.gyroOff);
  }, [prefs.gyroOff]);
  useEffect(() => {
    initHaptics();
    warmAudio();
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", unlock, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, []);
  const display = outgoing ?? session;
  const active = !!display && display.phase !== "complete";
  // The prologue (2026-11-15, `components/prologue.ts`): the opening cards
  // in a scene of their own, then a handoff, before the table appears.
  // `dealt` is the run whose handoff was answered, for this visit only: a
  // reload at the handoff asks again, which is harmless.
  const [dealt, setDealt] = useState<string | null>(null);
  const opening = prologue(display);
  const inPrologue =
    !!opening && !(opening.at === opening.length && dealt === runKey(display!));
  // The rival's introduction, once turned: the same scene language, mid-run.
  const rivalScene = !inPrologue && !motion && interlude(display);
  // A prologue card is turned for the table as it arrives: the scene shows
  // it, and the omen's reveal moment plays over it.
  useEffect(() => {
    if (!inPrologue || motion || !opening || opening.at === opening.length)
      return;
    if (session?.phase !== "hidden") return;
    controller.tap();
    controller.settleAll();
  }, [inPrologue, motion, opening, session, controller]);
  useWakeLock(active);
  // A crawl's tray (2026-11-16) is a lazy chunk: fetch it while the table
  // is being read, so the first tap on the belt opens it at once.
  const crawling = !!display?.quest?.party;
  useEffect(() => {
    if (!crawling) return;
    const id = setTimeout(warmTray, 1200);
    return () => clearTimeout(id);
  }, [crawling]);
  useEffect(requestPersistence, []);
  // An evolution (a Rare Candy from the bag, 2026-11-01) plays over the
  // table, so the dialog it was used from steps aside for it.
  const form = display?.quest?.party?.form ?? 0;
  const [lastForm, setLastForm] = useState(form);
  if (form !== lastForm) {
    setLastForm(form);
    if (form > lastForm) setModal(null);
  }
  const { offlineReady, updateReady } = useAppUpdate();
  const standalone = useStandalone();
  useEffect(() => {
    if (!save(SETTINGS_KEY, prefs)) setNotice(true);
  }, [prefs]);
  // Mode-specific painted sets (League Ancient Mew/Relic, Quest Dragon/Oak)
  // are decoded once chosen or in play.
  const league =
    (prefs.choice === "quest" && prefs.config.quest === LEAGUE_QUEST) ||
    display?.config.quest === LEAGUE_QUEST;
  const realms =
    (prefs.choice === "quest" && prefs.config.quest === REALMS_QUEST) ||
    display?.config.quest === REALMS_QUEST;
  // Mode-specific painted tabletop surface: stone flagstones or exclusive Quest
  // theme in The Quest, exclusive League theme in Pokémon League, or Night Theme elsewhere.
  const nightTheme = resolveNightTheme(prefs.theme, display);
  const questTheme = resolveQuestTheme(prefs.questTheme, display);
  const leagueTheme = resolveLeagueTheme(prefs.leagueTheme, display);
  useEffect(() => {
    if (league) for (const src of leagueSurfaces(leagueTheme.id)) void preloadUrl(src);
  }, [league, leagueTheme.id]);
  useEffect(() => {
    if (realms) for (const src of questSurfaces(questTheme.id)) void preloadUrl(src);
  }, [realms, questTheme.id]);
  const activeQuest = display
    ? display.config.quest
    : prefs.choice === "quest"
      ? prefs.config.quest
      : undefined;
  const tableMode =
    activeQuest === REALMS_QUEST
      ? questTheme.id
      : activeQuest === LEAGUE_QUEST
        ? leagueTheme.id
        : nightTheme.id === "tavern"
          ? null
          : nightTheme.id;
  useEffect(() => {
    if (nightTheme.id !== "tavern") {
      void preloadUrl(orientedArt(nightTheme.tableArt));
      void preloadUrl(orientedArt(nightTheme.cardBack));
      void preloadUrl(nightThemeFrontSurface(nightTheme.id));
    }
  }, [nightTheme.id, nightTheme.tableArt, nightTheme.cardBack]);
  useEffect(() => {
    if (display?.config.heroic)
      for (const src of questHeroicSurfaces()) void preloadUrl(src);
  }, [display?.config.heroic]);
  useEffect(() => {
    const root = document.documentElement;
    if (tableMode) root.dataset.table = tableMode;
    else delete root.dataset.table;
    return () => {
      delete root.dataset.table;
    };
  }, [tableMode]);
  useEffect(() => {
    // Shared surfaces only: hero illustrations are retired from card fronts.
    // Tankard is only used on plain-game endings / image fallbacks.
    for (const src of coreFrameSurfaces()) void preloadUrl(src);
    for (const path of Object.values(theme.assets))
      if (path !== theme.assets.tankard) void preloadUrl(orientedArt(path));
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  const allPacks = [...packs, ...customPacks.map(toPackSummary)];
  const updateCustomPacks = (next: CustomPack[]) => {
    setCustomPacks(next);
    if (!saveCustomPacks(next)) setNotice(true);
    const validIds = new Set([...packs.map((p) => p.id), ...next.map((p) => p.id)]);
    setPrefs((prev) => {
      const kept = prev.config.packIds.filter((id) => validIds.has(id));
      const packIds = kept.length ? kept : [packs[0].id];
      return packIds.length === prev.config.packIds.length
        ? prev
        : { ...prev, config: { ...prev.config, packIds } };
    });
  };
  // Detect `#import=<payload>` House Rules deck links on boot or hash change.
  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith("#import=")) return;
      const payload = hash.slice("#import=".length).trim();
      if (!payload) return;
      void import("./app/pack-share")
        .then((m) => m.decodeSharedPack(payload))
        .then((decoded) => {
          if (decoded) setPendingImport(decoded);
          try {
            history.replaceState(
              null,
              "",
              window.location.pathname + window.location.search,
            );
          } catch {
            /* ignore */
          }
        });
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);
  // Warm the selected official packs' card chunks and full manifest while setup
  // is open, so Play starts from memory. Neither blocks the first screen.
  useEffect(() => {
    const officialIds = prefs.config.packIds.filter((id) => !isCustomPackId(id));
    if (!display && officialIds.length)
      void loadPackBundle(officialIds).catch(() => {});
  }, [display, prefs.config.packIds]);
  // A game opens through a View Transition, and so does the way back.
  const begin = (next: SessionState) =>
    screenChange(() => controller.start(next));
  const toSetup = () => {
    haptic("tap");
    screenChange(() => controller.clear());
  };
  const start = () => {
    const packIds = prefs.config.packIds.filter((id) =>
      allPacks.some((pack) => pack.id === id),
    );
    if (!packIds.length || starting) return;
    haptic("deal");
    if (!prefs.gyroOff) void requestGyroPermissionOnStart();
    const { quest, heroic, ...rest } = prefs.config;
    const open = unlocks(chronicleRef.current);
    const config = {
      ...rest,
      packIds,
      limit: MODE_LIMITS[prefs.choice],
      ...(prefs.choice === "quest" && quest ? { quest } : {}),
      // Heroic is The Quest's alone, once the Chronicle has earned it.
      ...(prefs.choice === "quest" &&
      quest === "dungeon" &&
      heroic &&
      open.has("heroic")
        ? { heroic }
        : {}),
    };
    setNews(null);
    setPrefs({ ...prefs, config });
    // A crawl is its own deck: the other selected packs sit it out, and stay
    // selected for the next game.
    const crawl =
      config.quest &&
      packs.find((p) => p.id === config.quest)?.quest?.party &&
      config.quest;
    const game = crawl ? { ...config, packIds: [crawl] } : config;
    const officialIds = game.packIds.filter((id) => !isCustomPackId(id));
    const houseCards = customCardsFor(customPacks, game.packIds);
    const customDefs = customPacks.map(toPackDefinition);
    const ready = officialIds.length
      ? loadedPackBundle(officialIds)
      : { cards: [], packs: [] };
    const fresh = (bundle: {
      cards: Parameters<typeof createSession>[1];
      packs: Parameters<typeof createSession>[2];
    }) =>
      createSession(
        game,
        [...bundle.cards, ...houseCards],
        [...bundle.packs, ...customDefs],
        Math.random,
        open,
        rivalMemory(chronicleRef.current),
      );
    if (ready) return begin(fresh(ready));
    setStarting(true);
    setLoadFailed(false);
    loadPackBundle(officialIds)
      .then((bundle) => begin(fresh(bundle)))
      .catch(() => setLoadFailed(true))
      .finally(() => setStarting(false));
  };
  // Play again. A crawl draws a fresh omen and fresh floors from its pack,
  // so the next run is a different dungeon; anything else replays its own
  // snapshot (and so does a crawl whose cards can't load).
  const replay = (s: SessionState) => {
    if (starting) return;
    haptic("deal");
    if (!prefs.gyroOff) void requestGyroPermissionOnStart();
    setNews(null);
    if (!s.quest?.party) return begin(replaySession(s));
    const ready = loadedPackBundle(s.config.packIds);
    const fresh = (bundle: {
      cards: Parameters<typeof createSession>[1];
      packs: Parameters<typeof createSession>[2];
    }) =>
      createSession(
        s.config,
        bundle.cards,
        bundle.packs,
        Math.random,
        unlocks(chronicleRef.current),
        rivalMemory(chronicleRef.current),
      );
    if (ready) return begin(fresh(ready));
    setStarting(true);
    loadPackBundle(s.config.packIds)
      .then((bundle) => begin(fresh(bundle)))
      .catch(() => begin(replaySession(s)))
      .finally(() => setStarting(false));
  };
  const finish = (id: number) => controller.finish(id);
  const lair = lairScene(display);
  return (
    <MomentDirector
      session={session}
      motion={motion}
      undone={!!undone}
      secrets={chronicle.secrets}
    >
      {/* Covered by a sheet or dialog, the table holds still: its embers and
          the lair shader stop redrawing behind the scrim (2026-11-16). */}
      <Atmosphere
        hidden={hidden || !!modal}
        scene={
          activeQuest === REALMS_QUEST && questTheme.scene
            ? questTheme.scene
            : activeQuest === LEAGUE_QUEST && leagueTheme.scene
              ? leagueTheme.scene
              : (crawlScene(display) ??
                (activeQuest ? undefined : nightTheme.scene))
        }
        tableTheme={tableMode ?? "tavern"}
        tension={computeTension(display)}
        lair={lair}
      />
      <Announcer />
      <main
        className={`${active ? "app playing" : "app"} ${hidden ? "suspended" : ""} ${
          // A Pokémon League game deals every card in the Ancient Mew / Relic pair.
          display?.config.quest === LEAGUE_QUEST ? "league-deck" : ""
        } ${
          // The Quest deals every card in the matched Oak & Dragon pair
          // (and Obsidian-Ember on Heroic runs).
          display?.config.quest === REALMS_QUEST ? "quest-deck" : ""
        } ${display?.config.heroic ? "heroic-deck" : ""} ${
          display?.quest?.party ? "crawl-deck" : ""
        } ${
          // The Quest 2.1: the dragon's lair, in its colours.
          lair ? `lair-fight lair-${lair.scene}` : ""
        }`}
        style={{ ...motionStyles, ...(lair ? dragonStyle(lair.id) : {}) }}
      >
        {!display &&
          !corrupt &&
          !standalone &&
          !installHelpDismissed &&
          isIOSSafari(navigator) && (
            <IconButton
              className="install-info"
              label="Add to Home Screen help"
              onClick={() => setModal("install")}
            >
              <svg
                className="ui-icon"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 10.5v6M12 7.5h.01" />
              </svg>
            </IconButton>
          )}
        {active && !inPrologue && !rivalScene && (
          <TopBar
            session={display}
            disabled={!!motion}
            onOpenMeter={() => {
              haptic("tap");
              setModal(display.quest?.party ? "party" : "badges");
            }}
            onOpenMenu={() => {
              haptic("tap");
              setModal("menu");
            }}
            onOpenPrevious={() => {
              haptic("tap");
              setModal("recap");
            }}
            onOpenStrip={(next) => {
              haptic("tap");
              setModal(next);
            }}
          />
        )}
        {notice && (
          <Notice>
            Saving is unavailable. This game may not survive closing the app.
          </Notice>
        )}
        {loadFailed && !display && (
          <Notice>
            Couldn’t load the cards. Check the connection and try again.
          </Notice>
        )}
        {corrupt ? (
          <section className="recovery">
            <h1>
              This save lost
              <br />
              its place.
            </h1>
            <p>We couldn’t restore the previous game.</p>
            <Button
              onClick={() => {
                haptic("tap");
                controller.clear();
                setCorrupt(false);
              }}
            >
              Return to setup
            </Button>
          </section>
        ) : !display ? (
          <Setup
            prefs={prefs}
            packs={allPacks}
            starting={starting}
            onChange={setPrefs}
            onStart={start}
            chronicle={chronicle}
            onUnlockAll={() => {
              haptic("fanfare");
              keepChronicle({ ...chronicleRef.current, unlockedAll: true });
            }}
            customPacks={customPacks}
            onSaveCustomPacks={updateCustomPacks}
          />
        ) : display.phase === "complete" ? (
          <Completion
            count={display.discarded}
            record={questRecord(display)}
            quest={display.quest}
            ballad={ballad(display)}
            singleBlow={singleBlow(display)}
            dragon={
              findCard(display, display.previousId ?? "")?.lairFight
                ? findCard(display, display.previousId ?? "")
                : undefined
            }
            news={
              news && {
                ...news,
                firsts: news.firsts.map(
                  (id) => findCard(display, id)?.title ?? "A dragon",
                ),
              }
            }
            league={display.quest?.packId === "pokemon"}
            packId={display.quest?.packId}
            packTitles={display.config.packIds
              .map((id) => allPacks.find((p) => p.id === id)?.title)
              .filter((t): t is string => !!t)}
            mode={
              packs.find((p) => p.id === display.quest?.packId)?.quest?.mode
            }
            celebrate={motion === "complete"}
            starting={starting}
            onReplay={() => replay(display)}
            onSetup={toSetup}
            onFinish={() => finish(transition)}
            onUndo={
              undoable
                ? () => {
                    haptic("select");
                    controller.undo();
                  }
                : undefined
            }
          />
        ) : inPrologue || rivalScene ? (
          <Suspense fallback={null}>
            <Prologue
              session={display}
              at={inPrologue ? opening! : null}
              busy={!!motion}
              onContinue={() => {
                haptic("select");
                controller.tap();
                controller.settleAll();
              }}
              onOffer={(index) => {
                haptic("select");
                controller.offer(index);
                controller.settleAll();
              }}
              onDeal={() => {
                haptic("deal");
                screenChange(() => setDealt(runKey(display)));
              }}
              onMenu={() => {
                haptic("tap");
                setModal("menu");
              }}
            />
          </Suspense>
        ) : (
          <>
            <Play
              session={display}
              motion={motion}
              transition={transition}
              finishingRoll={finishingRoll}
              onTap={() => controller.tap()}
              onChoose={(option) => {
                haptic(option === "roll" ? "roll" : "discard");
                controller.choose(option);
              }}
              onSettle={(won, spoil) => controller.settle(won, spoil)}
              onSpend={(item) => {
                haptic("select");
                controller.spend(item);
              }}
              onOffer={(index, branch) => {
                haptic("select");
                controller.offer(index, branch);
              }}
              onCatch={() => {
                haptic("roll");
                controller.catch(true);
              }}
              onBall={(ball) => {
                haptic("roll");
                controller.ball(ball);
              }}
              onRelease={() => {
                haptic("discard");
                controller.catch(false);
              }}
              onSend={(id) => {
                haptic("select");
                controller.send(id);
              }}
              onSpoils={(index) => {
                haptic("success");
                controller.spoils(index);
              }}
              onKeepGear={() => {
                haptic("tap");
                controller.keepGear();
              }}
              onCashOut={() => {
                haptic("success");
                controller.cashOut();
              }}
              onPress={() => {
                haptic("roll");
                controller.press();
              }}
              onRedo={() => {
                haptic("roll");
                controller.redo();
              }}
              onRival={(answer) => {
                haptic("warning");
                controller.rival(answer);
              }}
              onRevealRoll={() => controller.revealRoll()}
              onFinish={finish}
              nightDice={
                display.config.quest === REALMS_QUEST
                  ? questTheme.dice
                  : display.config.quest === LEAGUE_QUEST
                    ? leagueTheme.dice
                    : display.config.quest
                      ? undefined
                      : nightTheme.dice
              }
            />
            <StageBanner session={display} />
          </>
        )}
        {/* Mounted through the prologue and the rival's scene too, so the
            news of the card a scene put aside (what the rival took) is
            seen as the table comes back. */}
        {active && <PartyNewsBanner session={display} />}
        {!active && !motion && updateReady && (
          <Button
            variant="text-button"
            className="update"
            onClick={() => location.reload()}
          >
            Update game
          </Button>
        )}
        {display?.quest?.party && (
          <PartyPulse party={display.quest.party} hidden={hidden} />
        )}
        <GameDialogs
          onSpend={(item) => controller.spend(item)}
          onDrop={(drop) => controller.drop(drop)}
          onUndo={undoable && !motion ? () => controller.undo() : undefined}
          modal={modal}
          setModal={setModal}
          session={session}
          prefs={prefs}
          onChangePrefs={setPrefs}
          offlineReady={offlineReady}
          onHideInstallHelp={() => {
            setInstallHelpDismissed(true);
            save(INSTALL_HELP_KEY, true);
            setModal(null);
          }}
          onEnd={() => {
            // The brief dice-result reveal can start under the open menu;
            // settle it so a confirmed End game is never ignored.
            controller.settleAll();
            screenChange(() => {
              controller.clear();
              setModal(null);
            });
          }}
        />
        {pendingImport && (
          <Suspense fallback={null}>
            <ImportPackModal
              pack={pendingImport}
              exists={customPacks.some((p) => p.id === pendingImport.id)}
              onImport={() => {
                const exists = customPacks.some(
                  (p) => p.id === pendingImport.id,
                );
                const next = exists
                  ? customPacks.map((p) =>
                      p.id === pendingImport.id ? pendingImport : p,
                    )
                  : [...customPacks, pendingImport];
                updateCustomPacks(next);
                setPrefs((prev) =>
                  prev.config.packIds.includes(pendingImport.id)
                    ? prev
                    : {
                        ...prev,
                        config: {
                          ...prev.config,
                          packIds: [...prev.config.packIds, pendingImport.id],
                        },
                      },
                );
                setPendingImport(null);
              }}
              onClose={() => setPendingImport(null)}
            />
          </Suspense>
        )}
      </main>
    </MomentDirector>
  );
}
document.documentElement.dataset.release =
  import.meta.env.VITE_RELEASE_ID || "development";
const root = createRoot(document.getElementById("root")!);
const params = new URLSearchParams(location.search);
const renderApp = () =>
  root.render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>,
  );
if (import.meta.env.DEV && params.get("preview") === "1") {
  void import("./workshop/Preview").then(({ default: Preview }) =>
    root.render(
      <React.StrictMode>
        <Preview />
      </React.StrictMode>,
    ),
  );
} else if (import.meta.env.DEV && params.get("review") === "1") {
  void import("./workshop/CardReview").then(({ default: CardReview }) =>
    root.render(
      <React.StrictMode>
        <CardReview />
      </React.StrictMode>,
    ),
  );
} else if (import.meta.env.DEV && params.get("moments") === "1") {
  void import("./workshop/Moments").then(({ default: Moments }) =>
    root.render(
      <React.StrictMode>
        <Moments />
      </React.StrictMode>,
    ),
  );
} else if (import.meta.env.DEV && params.get("workshop") === "1") {
  void import("./workshop/Workshop").then(({ default: Workshop }) =>
    root.render(
      <React.StrictMode>
        <Workshop />
      </React.StrictMode>,
    ),
  );
} else {
  // The painted surfaces are CSS images, which WebKit only discovers once the
  // element exists and never paints partially: a first launch would show the
  // fallback table and system serif until they arrive. Hold the first render
  // until the active theme's surfaces for that screen are decoded.
  const bootPrefs = loadPreferences();
  let resuming = false;
  let savedSession: SessionState | null = null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    resuming = raw !== null;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SessionState> | null;
      if (
        parsed &&
        typeof parsed === "object" &&
        Array.isArray(parsed.order) &&
        parsed.config &&
        Array.isArray(parsed.config.packIds)
      ) {
        savedSession = parsed as SessionState;
      }
    }
  } catch {
    // Storage unavailable or unreadable: the app opens on setup.
  }
  const savedQuest = savedSession?.config?.quest;
  const bootQuest = resolveQuestTheme(bootPrefs.questTheme, savedSession);
  const bootLeague = resolveLeagueTheme(bootPrefs.leagueTheme, savedSession);
  const bootNight = resolveNightTheme(bootPrefs.theme, savedSession);
  const firstScreen: string[] = resuming
    ? savedQuest === LEAGUE_QUEST
      ? [...leagueSurfaces(bootLeague.id)]
      : savedQuest === REALMS_QUEST
        ? [
            ...questSurfaces(bootQuest.id),
            ...(savedSession?.config?.heroic ? questHeroicSurfaces() : []),
          ]
        : [
            orientedArt(bootNight.tableArt),
            orientedArt(bootNight.cardBack),
            nightThemeFrontSurface(bootNight.id),
          ]
    : [
        orientedArt(
          bootPrefs.choice === "quest" &&
            bootPrefs.config.quest === REALMS_QUEST
            ? bootQuest.tableArt
            : bootPrefs.choice === "quest" &&
                bootPrefs.config.quest === LEAGUE_QUEST
              ? bootLeague.tableArt
              : bootNight.tableArt,
        ),
        theme.assets.titleCrest,
      ];
  const fonts = ["700 1em Grenze", "italic 600 1em Grenze"].map((font) =>
    document.fonts.load(font).catch(() => undefined),
  );
  // A dead connection must not strand the app on bare wood; the themed
  // fallbacks take over after the cap.
  const cap = new Promise((resolve) => window.setTimeout(resolve, 4000));
  void Promise.race([
    Promise.all([...firstScreen.map(preloadUrl), ...fonts]),
    cap,
  ]).then(renderApp);
}
