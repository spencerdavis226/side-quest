// Persistent low-rate perimeter particle emitters for high-stakes revealed
// cards (climbing Pot, Boss/Dragon fights, Last Call, active Jinx). Strictly
// spawns on the under-card layer (`layer: "under"`) around the outer frame so
// card text remains completely unobstructed. Display only.

import type { CardDefinition, SessionState } from "../game/types";
import { stillMotion } from "./motion";
import { dragonColors } from "./dragon-colors";
import { flashLight } from "./lighting";
import { burst } from "../components/moments/particles";

export type CardAuraKind = "pot" | "boss" | "jinx" | "last-call";

export interface CardAuraSpec {
  kind: CardAuraKind;
  /** Intensity multiplier (1 = base, up to 5 on high Pot / enraged boss). */
  level: number;
  colors: string[];
  enraged?: boolean;
}

/** Pure resolver: determine whether the active revealed card carries a living
 * perimeter aura. Prioritizes boss > pot > last-call > jinx. */
export function resolveCardAura(
  session: SessionState | null | undefined,
  card: CardDefinition | null | undefined,
): CardAuraSpec | null {
  if (!session || !card) return null;
  const party = session.quest?.party;
  if (card.lairFight || card.encounter === "boss") {
    const enraged = !!(party?.duel?.enraged || party?.duel?.contest);
    const [bright, deep] = card.lairFight
      ? dragonColors(card.id)
      : ["#ffaa44", "#c82820"];
    return {
      kind: "boss",
      level: enraged ? 4 : 2,
      colors: [bright, deep, "#fff2cc"],
      enraged,
    };
  }
  if (card.pot) {
    const pulls = session.press ?? party?.press ?? 0;
    return {
      kind: "pot",
      level: Math.min(5, 1 + pulls),
      colors: ["#ffe698", "#f2b84b", "#ff7078"],
    };
  }
  if (card.lastCall) {
    return {
      kind: "last-call",
      level: 2,
      colors: ["#fff4c4", "#f5c84c", "#e09a24"],
    };
  }
  if (party?.jinx) {
    return {
      kind: "jinx",
      level: 1,
      colors: ["#c878ff", "#ff4a68", "#8a42d8"],
    };
  }
  return null;
}

/** Start a low-frequency perimeter rAF emitter around `getRect()`. Pauses when
 * `document.hidden` and is a no-op under Reduced Motion. */
export function startCardAuraEmitter(
  getRect: () => DOMRect | null,
  spec: CardAuraSpec,
): () => void {
  if (typeof document === "undefined" || stillMotion()) return () => {};
  let frame = 0;
  let lastEmit = 0;
  const intervalMs = spec.enraged
    ? 290
    : Math.max(300, 480 - (spec.level - 1) * 42);
  let lastPulse = 0;

  const step = (now: number) => {
    if (!document.hidden && now - lastEmit >= intervalMs) {
      lastEmit = now;
      const r = getRect();
      if (r && r.width > 0 && r.height > 0) {
        const edge = Math.floor(Math.random() * 4);
        let x = r.left + Math.random() * r.width;
        let y = r.top + Math.random() * r.height;
        let angle: number;
        if (edge === 0) {
          y = r.top - 2;
          angle = -Math.PI / 2;
        } else if (edge === 1) {
          x = r.right + 2;
          angle = 0;
        } else if (edge === 2) {
          y = r.bottom + 2;
          angle = Math.PI / 2;
        } else {
          x = r.left - 2;
          angle = Math.PI;
        }
        const preset =
          spec.kind === "jinx"
            ? "motes"
            : spec.kind === "boss"
              ? "embers"
              : "sparks";
        burst(preset, {
          x,
          y,
          count: spec.enraged ? 4 : Math.min(4, 1 + Math.floor(spec.level / 2)),
          colors: spec.colors,
          power: spec.enraged ? 0.24 : 0.16,
          angle,
          spread: 1.1,
          layer: "under",
        });
        if (
          (spec.enraged || (spec.kind === "pot" && spec.level >= 2)) &&
          now - lastPulse >= 1300
        ) {
          lastPulse = now;
          flashLight({
            x: r.left + r.width / 2,
            y: r.top + r.height / 2,
            color: spec.colors[0],
            intensity: spec.enraged ? 0.42 : 0.26,
            radius: 0.42,
            duration: 900,
          });
        }
      }
    }
    frame = requestAnimationFrame(step);
  };

  frame = requestAnimationFrame(step);
  return () => {
    if (frame) cancelAnimationFrame(frame);
  };
}
