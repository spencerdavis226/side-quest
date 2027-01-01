import { lazy, Suspense, useEffect, useState } from "react";
import type { Loot, SessionState } from "../game/types";
import { Button, Modal } from "../components/UI";
import { PackLogo } from "../components/PackMarks";
import { selectedPacks } from "../presentation/packs";
import {
  type BagDrop,
  cardMatchup,
  findCard,
  previousCard,
  questRecord,
  strikeOutcome,
} from "../game/engine";
import { QuestRecord } from "../components/QuestRecord";
import { trayPageFor } from "../components/trayTabs";
import { Guide } from "../components/Guide";
import type { Preferences } from "../app/persistence";
import { ThemeStudioModal } from "../components/ThemeStudioModal";
import { CardFrame } from "../components/Cards";
import { theme } from "../presentation/theme";
import { reducedMotion } from "../presentation/motion";
import {
  hasGyroPermission,
  requestGyroPermission,
  setGyroEnabled,
  supportsGyro,
} from "../presentation/gyro";
import {
  haptic,
  setHapticsEnabled,
  supportsHaptics,
} from "../app/haptics";
// The tray is its own lazy chunk, warmed as a crawl starts (`warmTray`).
const Tray = lazy(() => import("../components/tray/Tray"));
const CrawlMenu = lazy(() => import("../components/tray/Menu"));
export const warmTray = () => {
  void import("../components/tray/Tray");
  void import("../components/tray/Menu");
};
export type DialogName =
  | "menu"
  | "previous"
  | "end"
  | "install"
  | "badges"
  // A crawl's party, from the hearts stud.
  | "party"
  | "satchel"
  | "jinx"
  // The League's type matchup chip (2026-10-25).
  | "matchup"
  // The Quest's dragon lore runes (2026-11-14).
  | "lore"
  // The Quest's rival and their ledger (2026-11-15).
  | "rival"
  // The Quest's map, from the HUD's place (2026-11-16).
  | "map"
  | "guide"
  | "theme"
  // The previous card opened from the header's stud.
  | "recap"
  | null;
// Unmount just after the shared exit animation finishes. The timer is the
// bounded fallback, so a missing/again-changing animation can never strand the
// dialog open.
const EXIT_MS = theme.motion.dialogExit + 40;
export function GameDialogs({
  modal,
  setModal,
  session,
  prefs,
  onChangePrefs,
  offlineReady,
  onHideInstallHelp,
  onEnd,
  onSpend = () => {},
  onDrop = () => {},
  onUndo,
}: {
  modal: DialogName;
  setModal: (modal: DialogName) => void;
  session: SessionState | null;
  prefs: Preferences;
  onChangePrefs: (prefs: Preferences) => void;
  offlineReady: boolean;
  onHideInstallHelp: () => void;
  onEnd: () => void;
  /** Use a crawl item from the satchel (the draught, or a Tome, with the
   * path it picks for a forked adventurer). */
  onSpend?: (item: Loot, branch?: number) => void;
  /** Throw an item out, or let a caught Pokémon go. */
  onDrop?: (drop: BagDrop) => void;
  /** Take back the last move (one level, memory only); absent when there
   * is nothing to take back. */
  onUndo?: () => void;
}) {
  // Keep the last dialog mounted while it animates out, so pause states do not
  // pop away instantly.
  const [displayed, setDisplayed] = useState<DialogName>(modal);
  const [exiting, setExiting] = useState(false);
  useEffect(() => {
    if (modal) {
      setDisplayed(modal);
      setExiting(false);
      return;
    }
    if (!displayed) return;
    const reduced = reducedMotion();
    setExiting(true);
    const timer = setTimeout(
      () => {
        setDisplayed(null);
        setExiting(false);
      },
      reduced ? 0 : EXIT_MS,
    );
    return () => clearTimeout(timer);
  }, [modal, displayed]);
  if (displayed === "install")
    return (
      <Modal
        title="Add to Home Screen"
        onClose={() => setModal(null)}
        exiting={exiting}
      >
        <p>
          In Safari, open Share, choose <strong>Add to Home Screen</strong>,
          then <strong>Add</strong>. Leave Open as Web App enabled if offered.
        </p>
        <p>
          Install before you start a game: the Home Screen app keeps its own
          saved games, separate from Safari.
        </p>
        <p role="status">
          {offlineReady
            ? "Ready for offline play"
            : import.meta.env.DEV
              ? "Offline play is available in the production build."
              : "Preparing offline play…"}
        </p>
        <Button onClick={() => setModal(null)}>Got it</Button>
        <Button variant="text-button" onClick={onHideInstallHelp}>
          Already added — hide this hint
        </Button>
      </Modal>
    );
  const toggleSound = () => {
    haptic("select");
    const nextMuted = !prefs.muted;
    const { muted: _was, ...rest } = prefs;
    onChangePrefs(nextMuted ? { ...rest, muted: true } : rest);
  };
  const canHaptics = supportsHaptics();
  const toggleHaptics = () => {
    const nextOff = !prefs.hapticsOff;
    const { hapticsOff: _was, ...rest } = prefs;
    setHapticsEnabled(!nextOff);
    if (!nextOff) haptic("select");
    onChangePrefs(nextOff ? { ...rest, hapticsOff: true } : rest);
  };
  const canGyro = supportsGyro();
  const gyroOn = !prefs.gyroOff && hasGyroPermission();
  const toggleGyro = () => {
    haptic("select");
    if (gyroOn) {
      setGyroEnabled(false);
      onChangePrefs({ ...prefs, gyroOff: true });
      return;
    }
    void requestGyroPermission().then((ok) => {
      if (ok) {
        const { gyroOff: _was, ...rest } = prefs;
        setGyroEnabled(true);
        onChangePrefs(rest);
      }
    });
  };
  // A crawl's pause menu and its End game question (2026-11-16): one sheet
  // in the mode's look, the question asked on it.
  if ((displayed === "menu" || displayed === "end") && session?.quest?.party)
    return (
      <Suspense fallback={null}>
        <CrawlMenu
          session={session}
          step={displayed}
          exiting={exiting}
          muted={!!prefs.muted}
          onToggleSound={toggleSound}
          haptics={!prefs.hapticsOff}
          onToggleHaptics={canHaptics ? toggleHaptics : undefined}
          gyro={gyroOn}
          onToggleGyro={canGyro ? toggleGyro : undefined}
          onClose={() => setModal(null)}
          onPrevious={
            session.previousId ? () => setModal("previous") : undefined
          }
          onUndo={onUndo}
          onTheme={() => setModal("theme")}
          onGuide={() => setModal("guide")}
          onAskEnd={() => setModal("end")}
          onBack={() => setModal("menu")}
          onEnd={onEnd}
        />
      </Suspense>
    );
  if (displayed === "theme") {
    const q = session?.config.quest;
    const mode = q === "dungeon" ? "quest" : q === "pokemon" ? "league" : "standard";
    return (
      <ThemeStudioModal
        mode={mode}
        prefs={prefs}
        exiting={exiting}
        onChange={onChangePrefs}
        onClose={() => setModal(null)}
      />
    );
  }
  if (displayed === "menu" || displayed === "end") {
    const asking = displayed === "end";
    const cardNum = session ? session.discarded + 1 : 0;
    const limit = session?.config.limit;
    return (
      <Modal
        title={asking ? "Call it a night?" : "Paused"}
        onClose={() => setModal(asking ? "menu" : null)}
        exiting={exiting}
      >
        {asking ? (
          <div className="plain-menu-ask">
            <p>End this game and return to setup? Your progress will be cleared.</p>
            <div className="plain-menu-ask-actions">
              <Button
                className="danger-primary"
                onClick={() => {
                  haptic("heavy");
                  onEnd();
                }}
              >
                End game
              </Button>
              <Button
                variant="text-button"
                onClick={() => {
                  haptic("tap");
                  setModal(null);
                }}
              >
                Keep playing
              </Button>
            </div>
          </div>
        ) : (
          <>
            {session && (
              <div className="plain-menu-meta">
                <span className="plain-menu-count">
                  {limit ? `Card ${cardNum} / ${limit}` : `Card ${cardNum} · Endless`}
                </span>
                <div
                  className="active-pack-list"
                  role="group"
                  aria-label="Packs in this game"
                >
                  {selectedPacks(session.config.packIds).map((pack) => (
                    <PackLogo key={pack.id} pack={pack} />
                  ))}
                </div>
              </div>
            )}
            <nav className="plain-menu-grid" aria-label="Game menu">
              {onUndo && (
                <Button
                  variant="menu-row"
                  className="plain-menu-row"
                  onClick={() => {
                    haptic("select");
                    onUndo();
                    setModal(null);
                  }}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                  </svg>
                  <span>Undo last move</span>
                  <span className="chev" aria-hidden="true">›</span>
                </Button>
              )}
              <Button
                variant="menu-row"
                className="plain-menu-row"
                aria-pressed={!prefs.muted}
                onClick={toggleSound}
              >
                <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                  {prefs.muted ? (
                    <path d="M16 9l5 6M21 9l-5 6" />
                  ) : (
                    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.8a8.5 8.5 0 0 1 0 12.4" />
                  )}
                </svg>
                <span>{prefs.muted ? "Sound: Off" : "Sound: On"}</span>
                <span className="chev" aria-hidden="true">›</span>
              </Button>
              {canHaptics && (
                <Button
                  variant="menu-row"
                  className="plain-menu-row"
                  aria-pressed={!prefs.hapticsOff}
                  onClick={toggleHaptics}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="7" y="4" width="10" height="16" rx="2" />
                    {!prefs.hapticsOff && (
                      <path d="M3.5 8.5v7M20.5 8.5v7" />
                    )}
                  </svg>
                  <span>{prefs.hapticsOff ? "Haptics: Off" : "Haptics: On"}</span>
                  <span className="chev" aria-hidden="true">›</span>
                </Button>
              )}
              {canGyro && (
                <Button
                  variant="menu-row"
                  className="plain-menu-row"
                  aria-pressed={gyroOn}
                  onClick={toggleGyro}
                >
                  <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="6" y="3" width="12" height="18" rx="2.5" />
                    <path d="M10 18h4" />
                  </svg>
                  <span>{gyroOn ? "Motion tilt: On" : "Motion tilt: Off"}</span>
                  <span className="chev" aria-hidden="true">›</span>
                </Button>
              )}
              <Button
                variant="menu-row"
                className="plain-menu-row"
                onClick={() => {
                  haptic("tap");
                  setModal("theme");
                }}
              >
                <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="16" rx="3" />
                  <circle cx="12" cy="12" r="3.5" />
                </svg>
                <span>Table &amp; deck</span>
                <span className="chev" aria-hidden="true">›</span>
              </Button>
              <Button
                variant="menu-row"
                className="plain-menu-row"
                onClick={() => {
                  haptic("tap");
                  setModal("guide");
                }}
              >
                <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
                </svg>
                <span>How to play</span>
                <span className="chev" aria-hidden="true">›</span>
              </Button>
              <Button
                variant="menu-row"
                className="plain-menu-row danger"
                onClick={() => {
                  haptic("warning");
                  setModal("end");
                }}
              >
                <svg className="ui-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M10 3H5v18h5M15 8l4 4-4 4M19 12H9" />
                </svg>
                <span>End game</span>
                <span className="chev" aria-hidden="true">›</span>
              </Button>
            </nav>
          </>
        )}
      </Modal>
    );
  }
  if (
    (displayed === "previous" || displayed === "recap") &&
    session?.previousId
  )
    return (
      <Modal
        title="Previous card"
        onClose={() => setModal(null)}
        exiting={exiting}
      >
        <CardFrame
          roll={session.previousRoll}
          packIds={session.config.packIds}
          card={previousCard(session)!}
          matchup={cardMatchup(
            session.quest,
            findCard(session, session.previousId)!,
          )}
          strike={strikeOutcome(
            session.quest,
            findCard(session, session.previousId)!,
          )}
        />
      </Modal>
    );
  const record = session && questRecord(session);
  if (
    (displayed === "party" ||
      displayed === "badges" ||
      displayed === "satchel" ||
      displayed === "jinx" ||
      displayed === "matchup" ||
      displayed === "lore" ||
      displayed === "rival" ||
      displayed === "map") &&
    record?.party &&
    session
  )
    // A crawl's tray (2026-11-16): the hearts stud and every segment of the
    // HUD's belt open it on their own page.
    return (
      <Suspense fallback={null}>
        <Tray
          session={session}
          open={trayPageFor(session, displayed)}
          exiting={exiting}
          onClose={() => setModal(null)}
          onSpend={onSpend}
          onDrop={onDrop}
        />
      </Suspense>
    );
  if (displayed === "guide") {
    const party = session?.quest?.party;
    return (
      <Modal
        title="How to play"
        onClose={() => setModal(null)}
        exiting={exiting}
      >
        <Guide
          crawl={
            party && session?.quest
              ? {
                  packId: session.quest.packId,
                  hearts: party.max,
                }
              : undefined
          }
        />
      </Modal>
    );
  }
  if (displayed === "badges" && record)
    return (
      <Modal
        title={record.label}
        onClose={() => setModal(null)}
        exiting={exiting}
      >
        <QuestRecord
          record={record}
          league={session?.quest?.packId === "pokemon"}
        />
      </Modal>
    );
  return null;
}
