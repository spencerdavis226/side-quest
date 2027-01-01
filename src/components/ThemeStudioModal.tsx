import type { Preferences } from "../app/persistence";
import { NIGHT_THEMES, type NightThemeChoice } from "../presentation/night-themes";
import {
  LEAGUE_THEMES,
  QUEST_THEMES,
  type LeagueThemeChoice,
  type QuestThemeChoice,
} from "../presentation/mode-themes";
import { asset } from "../presentation/theme";
import { haptic } from "../app/haptics";
import { Button, Modal } from "./UI";

export type ThemeStudioMode = "standard" | "quest" | "league";

export function ThemeStudioModal({
  mode,
  prefs,
  exiting = false,
  onChange,
  onClose,
}: {
  mode: ThemeStudioMode;
  prefs: Preferences;
  exiting?: boolean;
  onChange: (prefs: Preferences) => void;
  onClose: () => void;
}) {
  const pick = (next: Preferences) => {
    haptic("select");
    onChange(next);
  };
  const close = () => {
    haptic("tap");
    onClose();
  };
  if (mode === "quest") {
    const choice: QuestThemeChoice = prefs.questTheme ?? "auto";
    return (
      <Modal title="Quest theme" onClose={onClose} exiting={exiting}>
        <div className="modal-scroll">
          <div
            className="theme-gallery theme-gallery-4"
            role="group"
            aria-label="Quest theme"
          >
            <button
              type="button"
              className="theme-card"
              aria-pressed={choice === "auto"}
              onClick={() => pick({ ...prefs, questTheme: "auto" })}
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
                aria-pressed={choice === t.id}
                onClick={() => pick({ ...prefs, questTheme: t.id })}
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
        </div>
        <div className="modal-foot">
          <Button onClick={close}>Done</Button>
        </div>
      </Modal>
    );
  }

  if (mode === "league") {
    const choice: LeagueThemeChoice = prefs.leagueTheme ?? "auto";
    return (
      <Modal title="League theme" onClose={onClose} exiting={exiting}>
        <div className="modal-scroll">
          <div
            className="theme-gallery theme-gallery-4"
            role="group"
            aria-label="League theme"
          >
            <button
              type="button"
              className="theme-card"
              aria-pressed={choice === "auto"}
              onClick={() => pick({ ...prefs, leagueTheme: "auto" })}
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
                aria-pressed={choice === t.id}
                onClick={() => pick({ ...prefs, leagueTheme: t.id })}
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
        </div>
        <div className="modal-foot">
          <Button onClick={close}>Done</Button>
        </div>
      </Modal>
    );
  }

  const choice: NightThemeChoice = prefs.theme ?? "auto";
  return (
    <Modal title="Table and deck" onClose={onClose} exiting={exiting}>
      <div className="modal-scroll">
        <div
          className="theme-gallery theme-gallery-10"
          role="group"
          aria-label="Table and deck"
        >
          <button
            type="button"
            className="theme-card"
            aria-pressed={choice === "auto"}
            onClick={() => pick({ ...prefs, theme: "auto" })}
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
              aria-pressed={choice === t.id}
              onClick={() => pick({ ...prefs, theme: t.id })}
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
      </div>
      <div className="modal-foot">
        <Button onClick={close}>Done</Button>
      </div>
    </Modal>
  );
}
